// rekenhulp.js -- 678/329 (11 dec, foutrapport: "hoeveel is 12 keer 7" bleef 30 s op "Ik denk na" staan). Een som rekent de CODE uit:
// meteen, exact, zonder telefoon of model. Alleen getallen en + - x / (ook in woorden: plus, min, keer, maal, gedeeld door); geen eval.
// Wat geen gewone som is geeft null en gaat gewoon naar het brein. Puur rekenen: geen netwerk, geen opslag, geen klok.
(function (wortel, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak();
  else wortel.Rekenhulp = maak();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const WOORD = { 'plus': '+', 'en': '+', 'min': '-', 'minus': '-', 'keer': '*', 'maal': '*', 'x': '*', '×': '*', '*': '*', 'gedeeld door': '/', 'gedeeld': '/', 'delen door': '/', ':': '/', '/': '/', '÷': '/', '+': '+', '-': '-' };
  const ZEG = { '+': 'plus', '-': 'min', '*': 'keer', '/': 'gedeeld door' };
  function getal(s) { const g = Number(String(s).replace(',', '.')); return Number.isFinite(g) ? g : null; }
  function mooi(g) {
    const r = Math.round(g * 1e6) / 1e6;
    return String(r).replace('.', ',');
  }
  // 678/648h: getallen in woorden tot honderd ("zevenentwintig"); de spraakdienst schrijft ze zo.
  const EEN = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien', 'zestien', 'zeventien', 'achttien', 'negentien'];
  const TIEN = ['twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig'];
  const TELWOORD = new Map(EEN.map((w, i) => [w, i]).concat([['honderd', 100]]));
  TIEN.forEach((w, i) => { TELWOORD.set(w, 20 + 10 * i); for (let j = 1; j <= 9; j++) TELWOORD.set(`${EEN[j]}en${w}`, 20 + 10 * i + j); });
  const inCijfers = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[a-z]+/g, (w) => (TELWOORD.has(w) ? String(TELWOORD.get(w)) : w));
  // -> { som, uitkomst, zin } of null
  function reken(tekst) {
    let t = String(tekst || '').toLowerCase().replace(/[?!.]+$/g, '').trim();
    t = t.replace(/^(he|hey|hoi)?\s*(veronica|jarvis)\s*,?\s*/, '');
    t = t.replace(/^(hoeveel is|hoeveel|wat is|wat zijn|reken uit|bereken|wat geeft)\s+/, '').replace(/\s*(is|=)\s*$/, '').trim();
    if (!t || t.length > 80) return null;
    t = inCijfers(t);
    // tokens: getallen en operatoren (woorden eerst vervangen; "gedeeld door" voor "gedeeld")
    t = t.replace(/gedeeld door|delen door/g, ' / ').replace(/\b(plus|min|minus|keer|maal|gedeeld)\b/g, (w) => ` ${WOORD[w]} `)
      .replace(/(\d)\s*x\s*(\d)/g, '$1 * $2').replace(/[×÷:]/g, (w) => ` ${WOORD[w]} `);
    const delen = t.replace(/([+*/])/g, ' $1 ').replace(/(\d)\s*-\s*(\d)/g, '$1 - $2').trim().split(/\s+/);
    if (delen.length < 3 || delen.length % 2 === 0 || delen.length > 15) return null;
    const nums = [], ops = [];
    for (let i = 0; i < delen.length; i++) {
      if (i % 2 === 0) { if (!/^-?\d+([.,]\d+)?$/.test(delen[i])) return null; nums.push(getal(delen[i])); }
      else { if (!['+', '-', '*', '/'].includes(delen[i])) return null; ops.push(delen[i]); }
    }
    // eerst keer en gedeeld door, dan plus en min
    const n = nums.slice(), o = ops.slice();
    for (let i = 0; i < o.length;) {
      if (o[i] === '*' || o[i] === '/') {
        if (o[i] === '/' && n[i + 1] === 0) return { som: '', uitkomst: null, zin: 'Delen door nul kan niet.' };
        n.splice(i, 2, o[i] === '*' ? n[i] * n[i + 1] : n[i] / n[i + 1]); o.splice(i, 1);
      } else i++;
    }
    let u = n[0];
    for (let i = 0; i < o.length; i++) u = o[i] === '+' ? u + n[i + 1] : u - n[i + 1];
    const som = nums.map((g, i) => (i ? `${ZEG[ops[i - 1]]} ` : '') + mooi(g)).join(' ');
    return { som, uitkomst: u, zin: `${som} is ${mooi(u)}.`.replace(/^./, (c) => c.toUpperCase()) };
  }
  return { reken };
}));
