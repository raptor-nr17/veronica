// Stormhaven: geluid (678/154). Alles wordt ter plekke gemaakt met Web Audio -- geen geluidsbestanden, geen externe dienst, niets
// te downloaden. Het geluid start pas na de eerste tik (zo willen browsers het), en de keuze aan/uit wordt op dit toestel onthouden.
// Per soort geluid een rem (niet vaker dan elke `rem` ms), anders wordt een drukke golf een kakofonie.
(function (wortel) {
  'use strict';
  var SLEUTEL = (wortel.SPEL_GELUID_SLEUTEL || 'stormhaven_geluid');   // 678/159: het vissersspel zet zijn eigen sleutel
  var ctx = null, hoofd = null, zee = null, laatst = {};
  var aan = true;
  try { aan = localStorage.getItem(SLEUTEL) !== 'uit'; } catch (e) { aan = true; }

  // 678/252: EEN ECHTE KLANK. Eerst waren het kale piepjes (blokgolven, zonder ruimte). Nu loopt alles door een kleine "kamer":
  // een galm die we zelf uitrekenen (geen bestand), en een compressor die harde pieken afvlakt zodat niets schel wordt. De tonen
  // zijn gemaakt uit boventonen zoals een echt instrument: een bel (boventonen die NIET netjes op elkaar passen), hout (marimba:
  // korte, hoge boventonen), en een zachte snaar. Geluiden die bij elkaar horen staan in dezelfde toonladder (C-groot pentatonisch),
  // zodat twee geluiden tegelijk nooit vals klinken.
  var galm = null, droog = null;
  function maak() {
    if (ctx) return ctx;
    var AC = wortel.AudioContext || wortel.webkitAudioContext;
    if (!AC) return null;
    // 678/283: 24 kHz is genoeg (alles gaat toch door een filter op 9 kHz) en halveert het geheugen van de opnames
    try { ctx = new AC({ sampleRate: 24000 }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; return null; } }
    bouwKeten(ctx);
    return ctx;
  }
  function bouwKeten(c) {
    hoofd = c.createGain(); hoofd.gain.value = aan ? 0.9 : 0;
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    var warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 9000; warm.Q.value = 0.5;   // haalt het schelle eraf
    hoofd.connect(warm); warm.connect(comp); comp.connect(c.destination);
    droog = c.createGain(); droog.gain.value = 1; droog.connect(hoofd);
    galm = c.createGain(); galm.gain.value = 0.22;
    var conv = c.createConvolver(); conv.buffer = kamer(c, 1.7, 2.6);
    galm.connect(conv); conv.connect(hoofd);
  }
  // Een galm uitgerekend uit ruis die uitsterft, links en rechts net anders: zo klinkt het ruimtelijk. Vast zaad, geen toeval.
  function kamer(c, sec, verval) {
    var n = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, n, c.sampleRate);
    for (var k = 0; k < 2; k++) {
      var d = b.getChannelData(k), x = 777 + k * 4321, vorig = 0;
      for (var i = 0; i < n; i++) {
        x = (x * 1103515245 + 12345) & 0x7fffffff;
        var r = (x / 0x3fffffff) - 1; vorig = vorig * 0.55 + r * 0.45;   // iets donkerder dan witte ruis
        d[i] = vorig * Math.pow(1 - i / n, verval) * (i < c.sampleRate * 0.012 ? i / (c.sampleRate * 0.012) : 1);
      }
    }
    return b;
  }
  function uit(knoop, nat) {   // naar de luidsprekers, met zoveel galm als dit geluid hoort te hebben
    knoop.connect(droog);
    if (nat) { var s = ctx.createGain(); s.gain.value = nat; knoop.connect(s); s.connect(galm); }
  }

  // ruis (voor plons, wind, zee, explosie)
  var ruisBuf = null, bruinBuf = null;
  function ruis() {
    if (ruisBuf) return ruisBuf;
    ruisBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    var d = ruisBuf.getChannelData(0), x = 12345;
    for (var i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = (x / 0x3fffffff) - 1; }
    return ruisBuf;
  }
  function bruin() {   // "bruine" ruis: zacht en rond, zoals de zee of verre donder
    if (bruinBuf) return bruinBuf;
    bruinBuf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    var d = bruinBuf.getChannelData(0), x = 999, v = 0;
    for (var i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; v = (v + 0.02 * ((x / 0x3fffffff) - 1)) / 1.02; d[i] = v * 3.5; }
    return bruinBuf;
  }

  // Een omhulling: snel aan, rustig uitsterven. Nooit een klik aan het begin of eind.
  function omhul(g, t0, vol, aanval, duur) {
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + aanval);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duur);
  }
  // De oude enkele toon, maar rond (gefilterd) en met een beetje galm.
  function toon(freq, duur, vorm, vol, glijNaar, wacht, nat) {
    var t0 = ctx.currentTime + (wacht || 0);
    var o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = vorm || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (glijNaar) o.frequency.exponentialRampToValueAtTime(Math.max(20, glijNaar), t0 + duur);
    f.type = 'lowpass'; f.frequency.value = Math.min(12000, freq * 6); f.Q.value = 0.3;
    omhul(g, t0, vol || 0.2, 0.008, duur);
    o.connect(f); f.connect(g); uit(g, nat === undefined ? 0.3 : nat); o.start(t0); o.stop(t0 + duur + 0.05);
  }
  // Een instrumenttoon uit boventonen. soort: 'bel' (glazig, lang), 'hout' (marimba, kort), 'snaar' (zacht getokkeld), 'fluit'.
  var KLANK = {
    bel: [[1, 1, 1], [2.01, 0.45, 0.7], [2.76, 0.3, 0.55], [5.4, 0.12, 0.3], [8.93, 0.05, 0.18]],
    hout: [[1, 1, 1], [3.99, 0.28, 0.25], [9.9, 0.07, 0.1]],
    snaar: [[1, 1, 1], [2, 0.5, 0.7], [3, 0.25, 0.5], [4, 0.12, 0.35], [5, 0.06, 0.25]],
    fluit: [[1, 1, 1], [2, 0.12, 0.9], [3, 0.04, 0.8]]
  };
  function noot(freq, duur, soort, vol, wacht, nat) {
    var t0 = ctx.currentTime + (wacht || 0), delen = KLANK[soort] || KLANK.bel;
    var aanval = soort === 'fluit' ? 0.04 : soort === 'snaar' ? 0.004 : 0.002;
    delen.forEach(function (p, i) {
      if (freq * p[0] > 16000) return;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq * p[0], t0); o.detune.setValueAtTime(i ? (i % 2 ? 4 : -3) : 0, t0);
      if (soort === 'fluit') { var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 5.2; lg.gain.value = freq * 0.006; lfo.connect(lg); lg.connect(o.frequency); lfo.start(t0); lfo.stop(t0 + duur + 0.05); }
      omhul(g, t0, (vol || 0.15) * p[1], aanval, Math.max(0.03, duur * p[2]));
      o.connect(g); uit(g, nat === undefined ? 0.35 : nat); o.start(t0); o.stop(t0 + duur + 0.05);
    });
  }
  function geruis(duur, filterFreq, vol, type, glijNaar, wacht, nat, q) {
    var t0 = ctx.currentTime + (wacht || 0);
    var b = ctx.createBufferSource(); b.buffer = ruis();
    var f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(filterFreq, t0); if (q) f.Q.value = q;
    if (glijNaar) f.frequency.exponentialRampToValueAtTime(glijNaar, t0 + duur);
    var g = ctx.createGain(); omhul(g, t0, vol || 0.3, Math.min(0.01, duur / 4), duur);
    b.connect(f); f.connect(g); uit(g, nat === undefined ? 0.2 : nat); b.start(t0, Math.random() * 0.5); b.stop(t0 + duur + 0.05);
  }
  // Belletjes onder water: korte sinustjes die snel omhoog glijden (zo klinkt een luchtbel echt).
  function bellen(aantal, wacht, vol) {
    for (var i = 0; i < aantal; i++) {
      var f = 380 + ((i * 137) % 5) * 90;
      toon(f, 0.06 + (i % 3) * 0.02, 'sine', (vol || 0.05) * (1 - i / (aantal + 2)), f * 2.4, (wacht || 0) + i * 0.045 + (i % 2) * 0.02, 0.15);
    }
  }
  // Een rommel: bruine ruis, laag gefilterd, lang uitstervend.
  function rommel(duur, freq, vol, wacht) {
    var t0 = ctx.currentTime + (wacht || 0);
    var b = ctx.createBufferSource(); b.buffer = bruin();
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t0); f.frequency.exponentialRampToValueAtTime(Math.max(40, freq / 4), t0 + duur);
    var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.06); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duur);
    b.connect(f); f.connect(g); uit(g, 0.35); b.start(t0, 0.3); b.stop(t0 + duur + 0.05);
  }
  // Een vogelroep: een zaagtand door een smal filter, met een toonhoogte die stijgt en zakt (de "kie-auw" van een meeuw).
  function roep(van, top, naar, duur, vol, wacht) {
    var t0 = ctx.currentTime + (wacht || 0);
    var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(van, t0); o.frequency.exponentialRampToValueAtTime(top, t0 + duur * 0.3); o.frequency.exponentialRampToValueAtTime(naar, t0 + duur);
    var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 28; lg.gain.value = top * 0.03; lfo.connect(lg); lg.connect(o.frequency);
    f.type = 'bandpass'; f.frequency.setValueAtTime(top * 2.1, t0); f.Q.value = 2.2;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + duur * 0.15); g.gain.exponentialRampToValueAtTime(vol * 0.6, t0 + duur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duur);
    o.connect(f); f.connect(g); uit(g, 0.45); o.start(t0); lfo.start(t0); o.stop(t0 + duur + 0.05); lfo.stop(t0 + duur + 0.05);
  }

  // Toonladder: C-groot pentatonisch (C D E G A). Alles wat vrolijk is komt hieruit.
  var C5 = 523.25, D5 = 587.33, E5 = 659.26, G5 = 783.99, A5 = 880, C6 = 1046.5, E6 = 1318.5, G6 = 1568, C7 = 2093;

  var GELUIDEN = {
    klik: { rem: 40, doe: function () { toon(1700, 0.035, 'sine', 0.16, 900, 0, 0.05); geruis(0.018, 4500, 0.08, 'bandpass', null, 0, 0.02, 1.2); } },
    bouw: { rem: 60, doe: function () { noot(196, 0.25, 'hout', 0.22, 0, 0.25); geruis(0.06, 1200, 0.1, 'lowpass'); noot(262, 0.3, 'hout', 0.2, 0.12, 0.25); geruis(0.06, 1400, 0.08, 'lowpass', null, 0.12); } },
    verbeter: { rem: 60, doe: function () { [C5, E5, G5, C6].forEach(function (f, i) { noot(f, 0.5, 'hout', 0.14, i * 0.075); }); noot(C7, 0.9, 'bel', 0.04, 0.3, 0.5); } },
    munt: { rem: 60, doe: function () { noot(G6, 0.35, 'bel', 0.07, 0, 0.3); noot(C7, 0.55, 'bel', 0.07, 0.065, 0.4); } },
    fout: { rem: 150, doe: function () { noot(220, 0.3, 'hout', 0.16); noot(185, 0.4, 'hout', 0.16, 0.12); } },
    vuurtoren: { rem: 90, doe: function () { noot(1400, 0.4, 'bel', 0.1, 0, 0.5); } },
    dijkwerker: { rem: 110, doe: function () { geruis(0.14, 900, 0.24, 'bandpass', 500, 0, 0.1, 1.5); geruis(0.05, 300, 0.24, 'lowpass', null, 0.1); } },
    kanon: { rem: 120, doe: function () { toon(110, 0.3, 'sine', 0.4, 40, 0, 0.2); geruis(0.08, 5000, 0.2, 'lowpass', 800); rommel(1.0, 400, 0.4, 0.02); } },
    molen: { rem: 200, doe: function () { geruis(0.6, 500, 0.12, 'bandpass', 1400, 0, 0.3, 0.8); noot(98, 0.4, 'hout', 0.08, 0.1, 0.2); } },
    bliksem: { rem: 120, doe: function () { geruis(0.1, 6000, 0.2, 'highpass', null, 0, 0.6); geruis(0.35, 3000, 0.14, 'bandpass', 600, 0.04, 0.5); } },
    plons: { rem: 70, doe: function () { geruis(0.06, 3000, 0.14, 'bandpass', 1200, 0, 0.2, 0.9); geruis(0.35, 1600, 0.16, 'lowpass', 250, 0.02, 0.3); bellen(5, 0.08, 0.05); } },
    lek: { rem: 300, doe: function () { noot(A5, 0.3, 'bel', 0.1); noot(E5, 0.45, 'bel', 0.1, 0.18); } },
    hoorn: { rem: 500, doe: function () { [98, 98.6, 147].forEach(function (f, i) { var t0 = ctx.currentTime, o = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = 700; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(i < 2 ? 0.08 : 0.05, t0 + 0.25); g.gain.setValueAtTime(i < 2 ? 0.08 : 0.05, t0 + 1.1); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6); o.connect(fl); fl.connect(g); uit(g, 0.6); o.start(t0); o.stop(t0 + 1.7); }); } },
    baas: { rem: 800, doe: function () { toon(73, 1.2, 'sawtooth', 0.14, 55, 0, 0.5); rommel(1.4, 300, 0.35); noot(110, 1.0, 'snaar', 0.1, 0.1, 0.5); } },
    baasweg: { rem: 500, doe: function () { toon(120, 0.6, 'sine', 0.3, 40, 0, 0.3); rommel(1.2, 900, 0.4); [C5, E5, G5].forEach(function (f, i) { noot(f, 0.6, 'bel', 0.06, 0.4 + i * 0.1); }); } },
    donder: { rem: 400, doe: function () { geruis(0.08, 6000, 0.22, 'highpass', null, 0, 0.6); rommel(2.4, 700, 0.55, 0.05); rommel(1.6, 300, 0.4, 0.6); } },
    zand: { rem: 400, doe: function () { geruis(0.4, 1500, 0.14, 'bandpass', 600, 0, 0.2, 0.7); } },
    // 678/158
    netten: { rem: 120, doe: function () { geruis(0.16, 2200, 0.09, 'bandpass', 900, 0, 0.2, 1); noot(E5, 0.2, 'snaar', 0.05, 0.05); } },
    signaal: { rem: 600, doe: function () { toon(880, 0.15, 'sine', 0.08, 1760, 0, 0.4); geruis(0.6, 3000, 0.1, 'highpass', 800, 0.1, 0.6); [C6, E6, G6].forEach(function (f, i) { noot(f, 0.5, 'bel', 0.07, 0.3 + i * 0.09); }); } },
    mis: { rem: 120, doe: function () { geruis(0.16, 1400, 0.3, 'bandpass', 4000, 0, 0.15, 1.2); } },
    afslag: { rem: 300, doe: function () { [G5, C6, E6].forEach(function (f, i) { noot(f, 0.3, 'bel', 0.07, i * 0.07); }); } },
    // 678/159: het vissersspel
    hengel: { rem: 90, doe: function () { geruis(0.18, 5000, 0.12, 'bandpass', 1800, 0, 0.1, 2); toon(2200, 0.12, 'sine', 0.05, 3800, 0.03, 0.2); } },
    net: { rem: 120, doe: function () { geruis(0.3, 1600, 0.12, 'bandpass', 500, 0, 0.2, 0.9); geruis(0.3, 1200, 0.1, 'lowpass', 250, 0.18, 0.3); bellen(3, 0.25, 0.035); } },
    harpoen: { rem: 120, doe: function () { geruis(0.1, 3000, 0.1, 'bandpass', 900, 0, 0.2, 1.5); noot(330, 0.2, 'snaar', 0.08, 0.06); } },
    aalscholver: { rem: 150, doe: function () { roep(500, 700, 420, 0.25, 0.05); geruis(0.18, 1500, 0.1, 'lowpass', 300, 0.1); } },
    lamp: { rem: 120, doe: function () { noot(1760, 0.3, 'bel', 0.07); } },
    vangst: { rem: 70, doe: function () { geruis(0.2, 2000, 0.12, 'lowpass', 400, 0, 0.3); bellen(3, 0.05, 0.04); noot(G5, 0.3, 'hout', 0.1, 0.08); noot(C6, 0.4, 'hout', 0.1, 0.16); } },
    aas: { rem: 100, doe: function () { noot(D5, 0.2, 'snaar', 0.07); noot(A5, 0.25, 'snaar', 0.07, 0.06); } },
    bel: { rem: 600, doe: function () { noot(G6 / 2, 1.6, 'bel', 0.13, 0, 0.6); noot(G6 / 2, 1.6, 'bel', 0.11, 0.35, 0.6); } },
    // 678/247: Vrouwezand leeft ook in het geluid: een meeuw die roept, vleugels van opvliegende mussen.
    // 678/252: de meeuw lacht nu echt ("kie-auw, ha-ha"), en de vleugels fladderen (ruis die snel aan en uit gaat).
    meeuw: { rem: 4000, doe: function () { roep(700, 1150, 620, 0.42, 0.08); roep(760, 1050, 700, 0.14, 0.062, 0.5); roep(760, 1050, 700, 0.14, 0.056, 0.68); roep(740, 1000, 680, 0.14, 0.05, 0.86); } },
    vleugels: { rem: 1500, doe: function () { for (var i = 0; i < 9; i++) geruis(0.035, 1500 + (i % 3) * 400, 0.09 * (1 - i / 11), 'bandpass', 800, i * 0.055, 0.1, 0.8); } },
    winst: { rem: 800, doe: function () { [C5, E5, G5, C6].forEach(function (f, i) { noot(f, 0.6, 'hout', 0.15, i * 0.11); }); [C6, E6, G6].forEach(function (f) { noot(f, 1.4, 'bel', 0.06, 0.5, 0.6); }); } },
    verlies: { rem: 800, doe: function () { [G5, E5, D5, C5].forEach(function (f, i) { noot(f / 2, 0.7, 'snaar', 0.13, i * 0.2, 0.5); }); } },
  };

  function speel(naam) {
    if (!aan) return;
    var g = GELUIDEN[naam]; if (!g) return;
    if (!maak()) return;
    var nu = Date.now();
    if (laatst[naam] && nu - laatst[naam] < g.rem) return;
    laatst[naam] = nu;
    try { if (ctx.state === 'suspended' && !ctx.startRendering) ctx.resume(); g.doe(); } catch (e) { /* geen geluid is geen fout */ }
  }

  // De zee op de achtergrond. 678/280 (eigenaar: "veel te monotoon, ik word er gek van"): het was EEN ruis met twee vaste golfjes,
  // dus elke tien seconden precies hetzelfde. Nu drie lagen: een heel zachte, diepe ondergrond; losse GOLVEN die op wisselende
  // momenten aanrollen (soms klein, soms een flinke, links of rechts, met een breker en uitlopend schuim); en af en toe het kabbelen
  // van water tegen de kade. De volgorde komt uit een vast rijtje getallen (geen Math.random), maar herhaalt pas na lange tijd.
  var zeeZaad = 7;
  function zeeGetal() { zeeZaad = (zeeZaad * 1103515245 + 12345) & 0x7fffffff; return zeeZaad / 0x7fffffff; }
  function zeeGolf(groot) {
    var t0 = ctx.currentTime + 0.05, kracht = groot ? 0.75 + zeeGetal() * 0.25 : 0.25 + zeeGetal() * 0.45;
    var aan2 = 1.2 + zeeGetal() * 1.8, uitloop = 2.5 + zeeGetal() * 3.5 * kracht, kant = (zeeGetal() * 2 - 1) * 0.7;
    var pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null; if (pan) { pan.pan.setValueAtTime(kant, t0); pan.pan.linearRampToValueAtTime(kant * 0.4, t0 + aan2 + uitloop); }
    var eind = pan || ctx.createGain();
    // het aanrollen en breken: ruis waarvan het filter omhoog gaat tot de breker, en dan langzaam weer zakt
    var b = ctx.createBufferSource(); b.buffer = bruin(); b.loop = true;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.7;
    f.frequency.setValueAtTime(220, t0); f.frequency.exponentialRampToValueAtTime(700 + kracht * 1100, t0 + aan2); f.frequency.exponentialRampToValueAtTime(260, t0 + aan2 + uitloop);
    var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.05 + kracht * 0.09, t0 + aan2);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + aan2 + uitloop);
    b.connect(f); f.connect(g); g.connect(eind);
    // het schuim: hogere, zachte ruis die net na de breker komt en sissend wegloopt
    var s2 = ctx.createBufferSource(); s2.buffer = ruis(); s2.loop = true;
    var f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 0.6; f2.frequency.setValueAtTime(2600, t0 + aan2); f2.frequency.exponentialRampToValueAtTime(900, t0 + aan2 + uitloop);
    var g2 = ctx.createGain(); g2.gain.setValueAtTime(0.0001, t0); g2.gain.setValueAtTime(0.0001, t0 + aan2 * 0.85);
    g2.gain.exponentialRampToValueAtTime(0.006 + kracht * 0.022, t0 + aan2 + 0.25); g2.gain.exponentialRampToValueAtTime(0.0001, t0 + aan2 + uitloop * 0.9);
    s2.connect(f2); f2.connect(g2); g2.connect(eind);
    if (pan) uit(pan, 0.3); else uit(eind, 0.3);
    var stop = t0 + aan2 + uitloop + 0.1; b.start(t0, zeeGetal() * 3); b.stop(stop); s2.start(t0, zeeGetal()); s2.stop(stop);
    return aan2 + uitloop;
  }
  function zeeKabbel() {   // water dat tegen de kade klotst: een paar korte, lage klotsjes
    var n = 2 + Math.floor(zeeGetal() * 3);
    for (var i = 0; i < n; i++) geruis(0.12 + zeeGetal() * 0.1, 500 + zeeGetal() * 400, 0.025 + zeeGetal() * 0.02, 'lowpass', 180, i * (0.18 + zeeGetal() * 0.2), 0.25);
  }
  function zeeVolgende() {
    if (!zee) return;
    var r = zeeGetal(), wacht;
    if (r < 0.15) { zeeKabbel(); wacht = 1.5 + zeeGetal() * 3; }
    else { var duur = zeeGolf(r > 0.82); wacht = duur * (0.35 + zeeGetal() * 0.6) + (zeeGetal() < 0.2 ? 3 + zeeGetal() * 5 : 0); }   // soms overlappen ze, soms is het even stil
    zee.tik = setTimeout(zeeVolgende, wacht * 1000);
  }
  function zeeSynth(ja) {   // de nagemaakte zee: alleen als de echte opnames (nog) niet te laden zijn
    if (!maak()) return;
    if (ja && !zee && aan) {
      var b = ctx.createBufferSource(); b.buffer = bruin(); b.loop = true;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320;
      var g = ctx.createGain(); g.gain.value = 0.035;   // de ondergrond: zacht en diep, de golven doen het werk
      var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.043; lg.gain.value = 0.015; lfo.connect(lg); lg.connect(g.gain);
      var lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = 0.029; lg2.gain.value = 90; lfo2.connect(lg2); lg2.connect(f.frequency);
      b.connect(f); f.connect(g); uit(g, 0.2); b.start(); lfo.start(); lfo2.start();
      zee = { b: b, lfo: lfo, lfo2: lfo2, tik: null };
      zee.tik = setTimeout(zeeVolgende, 400);
    } else if (!ja && zee) {
      clearTimeout(zee.tik);
      try { zee.b.stop(); zee.lfo.stop(); zee.lfo2.stop(); } catch (e) { /* al gestopt */ }
      zee = null;
    }
  }

  // ---- 678/283: de ECHTE zee. Opnames (alle CC0, zie spel/zee/LICENTIES.md) in lagen, zoals het onderzoek "Zeegeluid met echte
  // opnames" aanraadt: twee lussen kabbelend water van ongelijke lengte (41 en 59 s: ze vallen pas na een half uur weer samen), een
  // lus dichtbij-water die harder wordt naarmate je dichter bij het water staat, wind bij wind of storm, en daartussen ECHTE golven
  // die breken (acht opnames) en meeuwen, elk op een wisselend moment, met een beetje andere toonhoogte, links of rechts, en nooit
  // twee keer dezelfde achter elkaar. Lukt laden niet (geen netwerk, file://), dan blijft de nagemaakte zee hierboven.
  var OPN = { basis: null, plan: null, buf: {}, laden: null, mis: false, wil: false, aan: false, n: {}, nabij: 0.6, storm: 0, wind: 0, laatst: {} };
  try { var cs = wortel.document && wortel.document.currentScript; OPN.basis = cs && cs.src ? cs.src.replace(/[^\/]*$/, '') + 'zee/' : null; } catch (e) { OPN.basis = null; }
  function opnExt() {
    try { var a = wortel.document.createElement('audio'); if (a.canPlayType && a.canPlayType('audio/webm; codecs="opus"')) return '.webm'; } catch (e) { /* oud */ }
    return '.m4a';
  }
  function opnDecodeer(ab) {   // ook de oude Safari-vorm met terugroepfuncties
    return new Promise(function (ok, nee) { var p = ctx.decodeAudioData(ab, ok, nee); if (p && p.then) p.then(ok, nee); });
  }
  function opnLaad(naam) {
    if (OPN.buf[naam]) return Promise.resolve(OPN.buf[naam]);
    return fetch(OPN.basis + naam + opnExt()).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(opnDecodeer).then(function (b) { OPN.buf[naam] = b; return b; });
  }
  function opnBegin() {   // eerst wat er altijd klinkt; golven, meeuwen en wind daarna, zodat de zee snel begint
    if (OPN.laden || OPN.mis || !OPN.basis || typeof fetch !== 'function') return OPN.laden;
    OPN.laden = fetch(OPN.basis + 'zee.json').then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (plan) {
      OPN.plan = plan;
      return Promise.all(plan.lus.map(function (l) { return opnLaad(l.naam); }).concat([opnLaad(plan.kabbel.naam)]));
    }).then(function () {
      if (OPN.wil && aan) { zeeSynth(false); opnStart(); }
      var rest = OPN.plan.golf.concat(OPN.plan.meeuw, OPN.plan.wind.map(function (w) { return w.naam; }));
      return rest.reduce(function (p, n) { return p.then(function () { return opnLaad(n).catch(function () { /* die laten we weg */ }); }); }, Promise.resolve());
    }).then(function () { if (OPN.aan && !OPN.n.wind) opnWind(); }).catch(function () { OPN.mis = true; });
    return OPN.laden;
  }
  function opnLus(naam, vol, filter) {
    var b = ctx.createBufferSource(); b.buffer = OPN.buf[naam]; b.loop = true;
    var g = ctx.createGain(); g.gain.value = 0.0001; b.connect(g); g.connect(filter || OPN.n.vol);
    b.start(ctx.currentTime + 0.02, zeeGetal() * Math.max(0, b.buffer.duration - 1));   // elke keer ergens anders beginnen
    g.gain.setTargetAtTime(vol, ctx.currentTime, 1.5); return { b: b, g: g };
  }
  function opnWind() { var w = OPN.plan && OPN.plan.wind[0]; if (!w || !OPN.buf[w.naam]) return; OPN.n.wind = opnLus(w.naam, opnWindVol()); }
  function opnWindVol() { return 0.0001 + 0.55 * Math.max(OPN.storm, OPN.wind * 0.5); }
  function opnKabbelVol() { return 0.05 + 0.5 * OPN.nabij; }
  function opnStart() {
    if (OPN.aan || !OPN.plan) return; OPN.aan = true;
    var vol = ctx.createGain(); vol.gain.value = 1; uit(vol, 0.15);
    var ver = ctx.createBiquadFilter(); ver.type = 'lowpass'; ver.frequency.value = opnVerFreq(); ver.connect(vol);   // ver van het water: dof
    OPN.n = { vol: vol, ver: ver };
    OPN.n.lussen = OPN.plan.lus.map(function (l, i) { return opnLus(l.naam, i ? 0.32 : 0.4, ver); });
    OPN.n.kabbel = opnLus(OPN.plan.kabbel.naam, opnKabbelVol());
    if (OPN.plan.wind.length && OPN.buf[OPN.plan.wind[0].naam]) opnWind();
    OPN.n.golfTik = setTimeout(opnGolf, 1500); OPN.n.meeuwTik = setTimeout(opnMeeuw, 9000 + zeeGetal() * 15000);
  }
  function opnVerFreq() { return 600 + 7000 * OPN.nabij * OPN.nabij; }
  function opnStop() {
    if (!OPN.aan) return; OPN.aan = false; clearTimeout(OPN.n.golfTik); clearTimeout(OPN.n.meeuwTik);
    var t = ctx.currentTime; (OPN.n.lussen || []).concat([OPN.n.kabbel, OPN.n.wind]).forEach(function (l) { if (!l) return;
      try { l.g.gain.setTargetAtTime(0.0001, t, 0.3); l.b.stop(t + 1.5); } catch (e) { /* al gestopt */ } });
    OPN.n = {};
  }
  function opnKies(lijst, soort) {   // nooit een van de laatste twee nog eens
    var weg = OPN.laatst[soort] || [], kan = lijst.filter(function (n) { return OPN.buf[n] && weg.indexOf(n) < 0; });
    if (!kan.length) kan = lijst.filter(function (n) { return OPN.buf[n]; }); if (!kan.length) return null;
    var n = kan[Math.floor(zeeGetal() * kan.length) % kan.length]; OPN.laatst[soort] = [n].concat(weg).slice(0, 2); return n;
  }
  function opnEen(naam, vol, pan, snelheid, filter) {
    var b = ctx.createBufferSource(); b.buffer = OPN.buf[naam]; b.playbackRate.value = snelheid;
    var g = ctx.createGain(); g.gain.value = vol; b.connect(g);
    var eind = g; if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); eind = p; }
    eind.connect(filter || OPN.n.vol); b.start(ctx.currentTime + 0.02); return b.buffer.duration / snelheid;
  }
  function opnGolf() {
    if (!OPN.aan) return;
    var n = opnKies(OPN.plan.golf, 'golf'), wacht;
    if (n && zeeGetal() > 0.12) {   // soms komt er even geen golf: rust hoort erbij
      var groot = zeeGetal() < 0.2 + OPN.storm * 0.5, vol = (groot ? 0.55 : 0.22 + zeeGetal() * 0.25) * (0.35 + 0.65 * OPN.nabij) * (1 + OPN.storm * 0.6);
      opnEen(n, vol, (zeeGetal() * 2 - 1) * 0.65, 0.86 + zeeGetal() * 0.2, OPN.n.ver);
    }
    wacht = (OPN.storm > 0.3 ? 1.8 + zeeGetal() * 3 : 3.5 + zeeGetal() * 7 + (zeeGetal() < 0.15 ? 6 : 0));
    OPN.n.golfTik = setTimeout(opnGolf, wacht * 1000);
  }
  function opnMeeuw() {
    if (!OPN.aan) return;
    if (OPN.storm < 0.5 && zeeGetal() > 0.25) { var n = opnKies(OPN.plan.meeuw, 'meeuw'); if (n) opnEen(n, 0.12 + zeeGetal() * 0.14, (zeeGetal() * 2 - 1) * 0.8, 0.92 + zeeGetal() * 0.16); }
    OPN.n.meeuwTik = setTimeout(opnMeeuw, (14 + zeeGetal() * 34) * 1000);
  }
  // het spel vertelt hoe dicht je bij het water staat (0-1) en of het waait of stormt (0-1); alles schuift zacht mee
  function zeeStand(o) {
    o = o || {}; if (typeof o.nabij === 'number') OPN.nabij = Math.max(0, Math.min(1, o.nabij));
    if (typeof o.storm === 'number') OPN.storm = Math.max(0, Math.min(1, o.storm)); if (typeof o.wind === 'number') OPN.wind = Math.max(0, Math.min(1, o.wind));
    if (!OPN.aan || !ctx) return; var t = ctx.currentTime;
    OPN.n.ver.frequency.setTargetAtTime(opnVerFreq(), t, 1.2);
    if (OPN.n.kabbel) OPN.n.kabbel.g.gain.setTargetAtTime(opnKabbelVol(), t, 1.2);
    if (OPN.n.wind) OPN.n.wind.g.gain.setTargetAtTime(opnWindVol(), t, 2);
  }
  function zeeAan(ja) {
    if (!maak()) return;
    OPN.wil = !!ja;
    if (ja && aan) {
      if (OPN.plan && OPN.buf[OPN.plan.lus[0].naam] && !OPN.mis) { zeeSynth(false); opnStart(); return; }
      zeeSynth(true); opnBegin();
    } else { zeeSynth(false); opnStop(); }
  }

  function zet(ja) {
    aan = !!ja;
    try { localStorage.setItem(SLEUTEL, aan ? 'aan' : 'uit'); } catch (e) { /* alleen voor nu */ }
    if (hoofd) hoofd.gain.value = aan ? 0.9 : 0;
    if (!aan) zeeAan(false);
  }

  // De eerste tik ergens op de pagina maakt het geluid wakker (browsers laten het daarvoor niet toe).
  function wek() { if (maak() && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* later */ } } }
  if (wortel.document) wortel.document.addEventListener('pointerdown', wek, { passive: true });

  wortel.SpelGeluid = { _proef: function (c) { ctx = c; ruisBuf = null; bruinBuf = null; bouwKeten(c); laatst = {}; }, speel: speel, zet: zet, aan: function () { return aan; }, zeeAan: zeeAan, zeeStand: zeeStand, zeeEcht: function () { return OPN.aan; }, GELUIDEN: Object.keys(GELUIDEN) };
})(typeof window !== 'undefined' ? window : this);
