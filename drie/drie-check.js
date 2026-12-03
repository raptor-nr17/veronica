// Havenschat (678/160): de ENE poort voor een level. Vorm (maten, doelen, tekst zonder cijfers of opmaak) en een proefspel: de
// proefspeler moet winnen met de zetten die er zijn, en wie zomaar de eerste zet doet die kan, mag niet winnen (te makkelijk).
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(require('./drie-kern.js'));
  else wortel.DrieCheck = maak(wortel.DrieKern);
})(typeof self !== 'undefined' ? self : this, function (Kern) {
  'use strict';
  var MAX_NAAM = 40, MAX_INTRO = 300;
  function tekstFout(t, max, veld) {
    if (typeof t !== 'string' || !t.trim()) return veld + ': leeg';
    if (t.length > max) return veld + ': te lang';
    if (/\d/.test(t)) return veld + ': bevat cijfers';
    if (/https?:|www\.|@/.test(t)) return veld + ': bevat een adres';
    if (/[<>{}\[\]`*_#|\\]/.test(t)) return veld + ': bevat opmaak of code';
    return null;
  }
  function getal(n, a, b) { return typeof n === 'number' && isFinite(n) && n >= a && n <= b && Math.floor(n) === n; }
  function vormFouten(l) {
    var f = [];
    if (!l || typeof l !== 'object') return ['geen level'];
    if (typeof l.id !== 'string' || !/^[a-z0-9-]{2,40}$/.test(l.id)) f.push('id');
    [tekstFout(l.naam, MAX_NAAM, 'naam'), tekstFout(l.intro, MAX_INTRO, 'intro')].forEach(function (x) { if (x) f.push(x); });
    if (!getal(l.breedte, 5, 9) || !getal(l.hoogte, 5, 10)) f.push('bord: breedte 5-9, hoogte 5-10');
    if (!getal(l.soorten, 4, 6)) f.push('soorten: 4-6');
    if (!getal(l.zetten, 5, 60)) f.push('zetten: 5-60');
    if (!getal(l.zaad, 0, 2147483647)) f.push('zaad');
    var d = l.doelen;
    if (!d || typeof d !== 'object' || !Object.keys(d).length) f.push('doelen: minstens een');
    else Object.keys(d).forEach(function (k) {
      if (k !== 'ijs' && Kern.SOORTEN.indexOf(k) < 0) f.push('doel ' + k + ': onbekend');
      else if (k !== 'ijs' && Kern.SOORTEN.indexOf(k) >= l.soorten) f.push('doel ' + k + ': die soort zit niet in dit level');
      else if (!getal(d[k], 1, 200)) f.push('doel ' + k + ': 1-200');
    });
    if (d && d.ijs && !(Array.isArray(l.ijs) && l.ijs.some(function (r) { return Array.isArray(r) && r.some(function (v) { return v > 0; }); }))) f.push('doel ijs zonder ijs');
    if (!Array.isArray(l.sterren) || l.sterren.length !== 3 || !(l.sterren[0] <= l.sterren[1] && l.sterren[1] <= l.sterren[2])) f.push('sterren: drie oplopende grenzen');
    return f;
  }
  function proefspel(l) {
    var bot = Kern.speelBot(l), lui = Kern.speelBot(l, { lui: true }), f = [];
    if (bot.status !== 'gewonnen') f.push('onmogelijk: de proefspeler verliest');
    if (lui.status === 'gewonnen') f.push('te makkelijk: zomaar zetten wint al');
    return { fouten: f, bot: bot, lui: lui };
  }
  function keur(l) {
    var f = vormFouten(l);
    if (f.length) return { goed: false, fouten: f };
    var p = proefspel(l);
    return { goed: !p.fouten.length, fouten: p.fouten, proef: { bot: p.bot, lui: p.lui } };
  }
  // Op de pagina: een vast level is al uitgespeeld door tools/drie/vaste-levels.js (en de test kijkt of levels.json daarmee klopt), dus
  // daar alleen de vorm -- het proefspel kost op een telefoon een seconde per level. Een level van het rek gaat door de hele poort.
  function speelbaar(l) {
    if (l && l.bron === 'rek') return l.bevestigd === true && keur(l).goed;
    return vormFouten(l).length === 0;
  }
  return { tekstFout: tekstFout, vormFouten: vormFouten, proefspel: proefspel, keur: keur, speelbaar: speelbaar };
});
