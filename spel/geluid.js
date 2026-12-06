// Stormhaven: geluid (678/154). Alles wordt ter plekke gemaakt met Web Audio -- geen geluidsbestanden, geen externe dienst, niets
// te downloaden. Het geluid start pas na de eerste tik (zo willen browsers het), en de keuze aan/uit wordt op dit toestel onthouden.
// Per soort geluid een rem (niet vaker dan elke `rem` ms), anders wordt een drukke golf een kakofonie.
(function (wortel) {
  'use strict';
  var SLEUTEL = (wortel.SPEL_GELUID_SLEUTEL || 'stormhaven_geluid');   // 678/159: het vissersspel zet zijn eigen sleutel
  var ctx = null, hoofd = null, zee = null, laatst = {};
  var aan = true;
  try { aan = localStorage.getItem(SLEUTEL) !== 'uit'; } catch (e) { aan = true; }

  function maak() {
    if (ctx) return ctx;
    var AC = wortel.AudioContext || wortel.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { ctx = null; return null; }
    hoofd = ctx.createGain(); hoofd.gain.value = aan ? 0.55 : 0; hoofd.connect(ctx.destination);
    return ctx;
  }

  // ruis (voor plons, wind, zee, explosie)
  var ruisBuf = null;
  function ruis() {
    if (ruisBuf) return ruisBuf;
    ruisBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    var d = ruisBuf.getChannelData(0), x = 12345;
    for (var i = 0; i < d.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; d[i] = (x / 0x3fffffff) - 1; }
    return ruisBuf;
  }

  function toon(freq, duur, vorm, vol, glijNaar, wacht) {
    var t0 = ctx.currentTime + (wacht || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = vorm || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (glijNaar) o.frequency.exponentialRampToValueAtTime(Math.max(20, glijNaar), t0 + duur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duur);
    o.connect(g); g.connect(hoofd); o.start(t0); o.stop(t0 + duur + 0.02);
  }
  function geruis(duur, filterFreq, vol, type, glijNaar, wacht) {
    var t0 = ctx.currentTime + (wacht || 0);
    var b = ctx.createBufferSource(); b.buffer = ruis();
    var f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.setValueAtTime(filterFreq, t0);
    if (glijNaar) f.frequency.exponentialRampToValueAtTime(glijNaar, t0 + duur);
    var g = ctx.createGain(); g.gain.setValueAtTime(vol || 0.3, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + duur);
    b.connect(f); f.connect(g); g.connect(hoofd); b.start(t0, Math.random() * 0.5); b.stop(t0 + duur + 0.02);
  }

  var GELUIDEN = {
    klik: { rem: 40, doe: function () { toon(660, 0.06, 'triangle', 0.12); } },
    bouw: { rem: 60, doe: function () { toon(330, 0.08, 'square', 0.1); toon(495, 0.12, 'square', 0.08, null, 0.07); } },
    verbeter: { rem: 60, doe: function () { toon(523, 0.1, 'triangle', 0.15); toon(659, 0.1, 'triangle', 0.15, null, 0.08); toon(784, 0.18, 'triangle', 0.15, null, 0.16); } },
    munt: { rem: 60, doe: function () { toon(988, 0.07, 'square', 0.07); toon(1319, 0.12, 'square', 0.07, null, 0.06); } },
    fout: { rem: 150, doe: function () { toon(180, 0.18, 'sawtooth', 0.1, 120); } },
    vuurtoren: { rem: 90, doe: function () { toon(1400, 0.09, 'sine', 0.06, 900); } },
    dijkwerker: { rem: 110, doe: function () { geruis(0.08, 900, 0.12, 'bandpass'); } },
    kanon: { rem: 120, doe: function () { toon(140, 0.18, 'sine', 0.35, 50); geruis(0.25, 600, 0.25); } },
    molen: { rem: 200, doe: function () { geruis(0.5, 400, 0.18, 'bandpass', 1500); } },
    bliksem: { rem: 120, doe: function () { geruis(0.12, 4000, 0.18, 'highpass'); toon(90, 0.12, 'sawtooth', 0.12, 60); } },
    plons: { rem: 70, doe: function () { geruis(0.22, 1800, 0.2, 'lowpass', 300); toon(380, 0.08, 'sine', 0.06, 220); } },
    lek: { rem: 300, doe: function () { toon(440, 0.15, 'square', 0.12); toon(330, 0.25, 'square', 0.12, null, 0.15); } },
    hoorn: { rem: 500, doe: function () { toon(196, 0.6, 'sawtooth', 0.12); toon(294, 0.6, 'sawtooth', 0.08); } },
    baas: { rem: 800, doe: function () { toon(73, 1.2, 'sawtooth', 0.22, 55); toon(110, 1.0, 'square', 0.08, 82); geruis(1.0, 300, 0.2); } },
    baasweg: { rem: 500, doe: function () { toon(120, 0.6, 'sine', 0.35, 40); geruis(0.9, 1200, 0.35, 'lowpass', 100); } },
    donder: { rem: 400, doe: function () { geruis(0.08, 6000, 0.3, 'highpass'); geruis(1.2, 500, 0.45, 'lowpass', 80, 0.05); toon(55, 0.8, 'sine', 0.3, 35, 0.05); } },
    zand: { rem: 400, doe: function () { geruis(0.35, 1200, 0.2, 'bandpass', 500); } },
    // 678/158
    netten: { rem: 120, doe: function () { geruis(0.1, 2200, 0.1, 'bandpass', 900); toon(520, 0.06, 'triangle', 0.05); } },
    signaal: { rem: 600, doe: function () { toon(880, 0.12, 'square', 0.1, 1760); geruis(0.6, 3000, 0.15, 'highpass', 800, 0.1); [1047, 1319].forEach(function (f, i) { toon(f, 0.2, 'triangle', 0.1, null, 0.25 + i * 0.1); }); } },
    mis: { rem: 120, doe: function () { geruis(0.12, 3000, 0.08, 'bandpass', 6000); } },
    afslag: { rem: 300, doe: function () { [784, 988, 1175].forEach(function (f, i) { toon(f, 0.09, 'square', 0.06, null, i * 0.07); }); } },
    // 678/159: het vissersspel
    hengel: { rem: 90, doe: function () { geruis(0.1, 5000, 0.07, 'highpass', 1500); toon(1200, 0.05, 'triangle', 0.05, 700); } },
    net: { rem: 120, doe: function () { geruis(0.25, 1400, 0.16, 'bandpass', 500); } },
    harpoen: { rem: 120, doe: function () { geruis(0.07, 3000, 0.12, 'bandpass'); toon(320, 0.12, 'sawtooth', 0.08, 160); } },
    aalscholver: { rem: 150, doe: function () { toon(900, 0.08, 'square', 0.05, 600); geruis(0.18, 1500, 0.12, 'lowpass', 300, 0.06); } },
    lamp: { rem: 120, doe: function () { toon(1600, 0.06, 'sine', 0.04, 1300); } },
    vangst: { rem: 70, doe: function () { geruis(0.16, 2200, 0.16, 'lowpass', 400); toon(620, 0.07, 'triangle', 0.07, 880); } },
    aas: { rem: 100, doe: function () { toon(700, 0.05, 'triangle', 0.08); toon(940, 0.07, 'triangle', 0.08, null, 0.05); } },
    bel: { rem: 600, doe: function () { [1568, 1568, 2093].forEach(function (f, i) { toon(f, 0.35, 'sine', 0.12, null, i * 0.18); }); } },
    // 678/247: Vrouwezand leeft ook in het geluid: een meeuw die roept, vleugels van opvliegende mussen
    meeuw: { rem: 4000, doe: function () { toon(1250, 0.22, 'triangle', 0.05, 820); toon(1350, 0.18, 'triangle', 0.045, 900, 0.26); toon(1300, 0.3, 'triangle', 0.04, 760, 0.5); } },
    vleugels: { rem: 1500, doe: function () { for (var i = 0; i < 5; i++) geruis(0.05, 2600, 0.06, 'bandpass', 1200, i * 0.06); } },
    winst: { rem: 800, doe: function () { [523, 659, 784, 1047].forEach(function (f, i) { toon(f, 0.25, 'triangle', 0.18, null, i * 0.13); }); } },
    verlies: { rem: 800, doe: function () { [392, 330, 262, 196].forEach(function (f, i) { toon(f, 0.35, 'triangle', 0.16, null, i * 0.18); }); } },
  };

  function speel(naam) {
    if (!aan) return;
    var g = GELUIDEN[naam]; if (!g) return;
    if (!maak()) return;
    var nu = Date.now();
    if (laatst[naam] && nu - laatst[naam] < g.rem) return;
    laatst[naam] = nu;
    try { if (ctx.state === 'suspended') ctx.resume(); g.doe(); } catch (e) { /* geen geluid is geen fout */ }
  }

  // De zee op de achtergrond: zachte, golvende ruis. Alleen tijdens het spelen.
  function zeeAan(ja) {
    if (!maak()) return;
    if (ja && !zee && aan) {
      var b = ctx.createBufferSource(); b.buffer = ruis(); b.loop = true;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      var g = ctx.createGain(); g.gain.value = 0.05;
      var lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.12; lg.gain.value = 0.035; lfo.connect(lg); lg.connect(g.gain);
      b.connect(f); f.connect(g); g.connect(hoofd); b.start(); lfo.start();
      zee = { b: b, lfo: lfo };
    } else if (!ja && zee) {
      try { zee.b.stop(); zee.lfo.stop(); } catch (e) { /* al gestopt */ }
      zee = null;
    }
  }

  function zet(ja) {
    aan = !!ja;
    try { localStorage.setItem(SLEUTEL, aan ? 'aan' : 'uit'); } catch (e) { /* alleen voor nu */ }
    if (hoofd) hoofd.gain.value = aan ? 0.55 : 0;
    if (!aan) zeeAan(false);
  }

  // De eerste tik ergens op de pagina maakt het geluid wakker (browsers laten het daarvoor niet toe).
  function wek() { if (maak() && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* later */ } } }
  if (wortel.document) wortel.document.addEventListener('pointerdown', wek, { passive: true });

  wortel.SpelGeluid = { speel: speel, zet: zet, aan: function () { return aan; }, zeeAan: zeeAan, GELUIDEN: Object.keys(GELUIDEN) };
})(typeof window !== 'undefined' ? window : this);
