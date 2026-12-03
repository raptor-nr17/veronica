// Havenschat (678/160): de eigen tekeningen. Elk stuk wordt hier met lijnen en vlakken getekend -- geen plaatjes, geen emoji, geen
// lettertype: zo ziet het spel er op elk toestel hetzelfde uit en is elke tekening van ons.
(function (wortel) {
  'use strict';
  var KLEUR = { vis: ['#3a8fd6', '#1d5f99'], anker: ['#8a96a3', '#4b5662'], schelp: ['#f2a3b8', '#c0607d'], zeester: ['#f39a3c', '#b8611a'],
    boei: ['#e5534b', '#ffffff'], roer: ['#b07a3f', '#6d4520'] };

  function rondje(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); }

  function vis(c, x, y, r) {
    var k = KLEUR.vis;
    c.fillStyle = k[1]; c.beginPath(); c.moveTo(x - r * 0.55, y); c.lineTo(x - r * 1.0, y - r * 0.5); c.lineTo(x - r * 0.95, y + r * 0.5); c.closePath(); c.fill();
    var g = c.createLinearGradient(x, y - r * 0.6, x, y + r * 0.6); g.addColorStop(0, '#7cc4f2'); g.addColorStop(1, k[0]);
    c.fillStyle = g; c.beginPath(); c.ellipse(x + r * 0.1, y, r * 0.75, r * 0.52, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = k[1]; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
    c.beginPath(); c.moveTo(x - r * 0.05, y - r * 0.45); c.quadraticCurveTo(x + r * 0.1, y, x - r * 0.05, y + r * 0.45); c.stroke();
    c.fillStyle = '#fff'; rondje(c, x + r * 0.45, y - r * 0.12, r * 0.16); c.fill();
    c.fillStyle = '#122'; rondje(c, x + r * 0.49, y - r * 0.12, r * 0.08); c.fill();
  }
  function anker(c, x, y, r) {
    var k = KLEUR.anker; c.strokeStyle = k[1]; c.lineCap = 'round'; c.lineWidth = r * 0.2;
    c.beginPath(); c.moveTo(x, y - r * 0.55); c.lineTo(x, y + r * 0.7); c.stroke();
    c.beginPath(); c.moveTo(x - r * 0.4, y - r * 0.25); c.lineTo(x + r * 0.4, y - r * 0.25); c.stroke();
    c.beginPath(); c.arc(x, y + r * 0.1, r * 0.62, Math.PI * 0.15, Math.PI * 0.85); c.stroke();
    c.lineWidth = r * 0.14; rondje(c, x, y - r * 0.72, r * 0.18); c.stroke();
    c.strokeStyle = k[0]; c.lineWidth = r * 0.08;
    c.beginPath(); c.moveTo(x, y - r * 0.5); c.lineTo(x, y + r * 0.62); c.stroke();
  }
  function schelp(c, x, y, r) {
    var k = KLEUR.schelp;
    c.fillStyle = k[0]; c.beginPath(); c.moveTo(x, y + r * 0.7);
    for (var i = 0; i <= 6; i++) { var a = Math.PI * (1.05 + i * 0.15); c.quadraticCurveTo(x + Math.cos(a - 0.08) * r * 0.95, y + r * 0.15 + Math.sin(a - 0.08) * r * 0.95, x + Math.cos(a) * r * 0.85, y + r * 0.15 + Math.sin(a) * r * 0.85); }
    c.closePath(); c.fill(); c.strokeStyle = k[1]; c.lineWidth = Math.max(1, r * 0.07); c.stroke();
    for (var j = 1; j < 6; j++) { var b = Math.PI * (1.05 + j * 0.15); c.beginPath(); c.moveTo(x, y + r * 0.65); c.lineTo(x + Math.cos(b) * r * 0.8, y + r * 0.15 + Math.sin(b) * r * 0.8); c.stroke(); }
    c.fillStyle = k[1]; c.fillRect(x - r * 0.22, y + r * 0.62, r * 0.44, r * 0.16);
  }
  function zeester(c, x, y, r) {
    var k = KLEUR.zeester; c.fillStyle = k[0]; c.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.38 : r * 0.92; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    c.closePath(); c.fill(); c.strokeStyle = k[1]; c.lineWidth = Math.max(1, r * 0.07); c.lineJoin = 'round'; c.stroke();
    c.fillStyle = '#ffe0b8';
    for (var j = 0; j < 5; j++) { var b = -Math.PI / 2 + j * Math.PI * 2 / 5; rondje(c, x + Math.cos(b) * r * 0.45, y + Math.sin(b) * r * 0.45, r * 0.07); c.fill(); }
    rondje(c, x, y, r * 0.1); c.fill();
  }
  function boei(c, x, y, r) {
    var k = KLEUR.boei;
    for (var i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? k[1] : k[0]; c.beginPath();
      c.arc(x, y, r * 0.82, i * Math.PI / 2 + Math.PI / 4, (i + 1) * Math.PI / 2 + Math.PI / 4);
      c.arc(x, y, r * 0.4, (i + 1) * Math.PI / 2 + Math.PI / 4, i * Math.PI / 2 + Math.PI / 4, true); c.closePath(); c.fill();
    }
    c.strokeStyle = '#7a1f1a'; c.lineWidth = Math.max(1, r * 0.06); rondje(c, x, y, r * 0.82); c.stroke(); rondje(c, x, y, r * 0.4); c.stroke();
  }
  function roer(c, x, y, r) {
    var k = KLEUR.roer; c.strokeStyle = k[1]; c.lineCap = 'round';
    c.lineWidth = r * 0.12;
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.18, y + Math.sin(a) * r * 0.18); c.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); c.stroke(); }
    c.strokeStyle = k[0]; c.lineWidth = r * 0.16; rondje(c, x, y, r * 0.6); c.stroke();
    c.fillStyle = k[1]; rondje(c, x, y, r * 0.2); c.fill();
    c.fillStyle = k[0]; for (var j = 0; j < 8; j++) { var b = j * Math.PI / 4; rondje(c, x + Math.cos(b) * r * 0.9, y + Math.sin(b) * r * 0.9, r * 0.09); c.fill(); }
  }
  function ijs(c, x, y, r) {
    c.fillStyle = 'rgba(200,235,255,.9)'; c.beginPath();
    for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3 + Math.PI / 6; c.lineTo(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85); }
    c.closePath(); c.fill(); c.strokeStyle = '#6fb3d9'; c.lineWidth = Math.max(1, r * 0.08); c.stroke();
    c.beginPath(); c.moveTo(x - r * 0.4, y - r * 0.2); c.lineTo(x, y + r * 0.05); c.lineTo(x + r * 0.3, y - r * 0.35); c.stroke();
  }
  var STUK = { vis: vis, anker: anker, schelp: schelp, zeester: zeester, boei: boei, roer: roer, ijs: ijs };

  // Een stuk, met een bijzonderheid eroverheen: een net (strepen), een vuurtoren (lichtkrans) of een draaikolk (een spiraal).
  function stuk(c, soort, x, y, r, tijd, bijzonder, richting) {
    c.save();
    if (bijzonder === 'draaikolk') {
      var g = c.createRadialGradient(x, y, r * 0.1, x, y, r); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.5, '#5fc3e4'); g.addColorStop(1, '#1d4f7a');
      c.fillStyle = g; rondje(c, x, y, r * 0.95); c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, r * 0.1); c.beginPath();
      for (var a = 0; a < Math.PI * 5; a += 0.2) { var rr = r * 0.85 * (1 - a / (Math.PI * 5)); c.lineTo(x + Math.cos(a + tijd * 4) * rr, y + Math.sin(a + tijd * 4) * rr); }
      c.stroke(); c.restore(); return;
    }
    if (bijzonder === 'vuurtoren') {
      c.fillStyle = 'rgba(255,230,120,' + (0.35 + 0.2 * Math.sin(tijd * 6)) + ')'; rondje(c, x, y, r * 1.08); c.fill();
    }
    (STUK[soort] || vis)(c, x, y, r);
    if (bijzonder === 'net') {
      c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = Math.max(1.5, r * 0.09);
      for (var i = -1; i <= 1; i++) { c.beginPath(); if (richting === 'h') { c.moveTo(x - r, y + i * r * 0.35); c.lineTo(x + r, y + i * r * 0.35); } else { c.moveTo(x + i * r * 0.35, y - r); c.lineTo(x + i * r * 0.35, y + r); } c.stroke(); }
    }
    if (bijzonder === 'vuurtoren') {   // een kleine vuurtoren in de hoek
      c.fillStyle = '#fff'; c.fillRect(x + r * 0.45, y - r * 0.95, r * 0.3, r * 0.55);
      c.fillStyle = '#e5534b'; c.fillRect(x + r * 0.45, y - r * 0.8, r * 0.3, r * 0.12); c.fillRect(x + r * 0.45, y - r * 0.55, r * 0.3, r * 0.12);
      c.fillStyle = '#ffe27a'; c.fillRect(x + r * 0.48, y - r * 1.08, r * 0.24, r * 0.14);
    }
    c.restore();
  }
  // Een vakje van het bord, met ijs (een of twee laagjes) eronder.
  function vakje(c, x, y, w, wissel, ijsLaag) {
    c.fillStyle = wissel ? '#2a6f9a' : '#256590'; c.fillRect(x, y, w, w);
    if (ijsLaag > 0) {
      c.fillStyle = ijsLaag > 1 ? 'rgba(220,245,255,.75)' : 'rgba(200,235,255,.45)'; c.fillRect(x + 2, y + 2, w - 4, w - 4);
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x + w * 0.15, y + w * 0.3); c.lineTo(x + w * 0.4, y + w * 0.45); c.lineTo(x + w * 0.35, y + w * 0.7);
      if (ijsLaag > 1) { c.moveTo(x + w * 0.6, y + w * 0.15); c.lineTo(x + w * 0.75, y + w * 0.4); c.lineTo(x + w * 0.9, y + w * 0.45); }
      c.stroke();
    }
  }
  wortel.DrieTekening = { stuk: stuk, vakje: vakje, KLEUR: KLEUR };
})(typeof self !== 'undefined' ? self : this);
