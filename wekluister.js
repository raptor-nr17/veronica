// 678/389: ALTIJD LUISTEREN, ZONDER KNOP (wens van de eigenaar, 13 dec: "volledig autonoom spraak, zonder pushen van knoppen").
// Puur rekenwerk, geen microfoon, geen netwerk, geen klok van zichzelf (de tijd komt van buiten):
//  - maakVad(): van een stroom 16 kHz-samples naar losse uitingen (energie-drempel die zich aanpast aan het achtergrondgeluid);
//  - naWekwoord(tekst): "Veronica, ..." of "Jarvis, ..." -> wat erna komt (Whisper schrijft de naam vaak anders);
//  - besluit(stand, tekst, nu): wat er met een verstane zin gebeurt (negeren / doorgeven / alleen "ja?").
// Het geluid gaat NOOIT naar een dienst buiten het eigen huis: verstaan doen de eigen telefoons of de lokale Whisper (veronica.js).
(function (wortel) {
  'use strict';
  const SR = 16000;
  const FRAME = 480;              // 30 ms
  const GESPREK_MS = 30000;       // na een antwoord of de groet: 30 s zonder wekwoord verder praten
  const WEK = ['veronika', 'jarvis'];

  function klank(w) {
    return String(w || '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z]/g, '')
      .replace(/c/g, 'k').replace(/w/g, 'v').replace(/f/g, 'v').replace(/y/g, 'i').replace(/ie/g, 'i')
      .replace(/sj|tj|dj|dsj/g, 'j').replace(/ch/g, 'g').replace(/ou|au/g, 'o').replace(/ee/g, 'e').replace(/aa/g, 'a')
      .replace(/(.)\1+/g, '$1');
  }
  function afstand(a, b) {
    const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
    let v = Array.from({ length: n + 1 }, (_, i) => i);
    for (let i = 1; i <= m; i++) {
      const w = [i];
      for (let j = 1; j <= n; j++) w[j] = Math.min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      v = w;
    }
    return v[n];
  }
  // Is dit woord (of dit paar woorden: "Vero nica", "Jar vis") een wekwoord? Streng genoeg dat "verkeer" of "jarig" niet telt.
  function lijkt(k) {
    if (k.length < 5) return false;
    return WEK.some((x) => {
      const kx = klank(x);
      if (k === kx) return true;
      if (k[0] !== kx[0]) return false;
      return Math.abs(k.length - kx.length) <= 2 && afstand(k, kx) <= (k.length >= 6 ? 2 : 1);
    });
  }
  // Whisper plakt de aanloop er soms aan vast ("Hefe Ronika" = "He, Veronica").
  function isWek(w) {
    const k = klank(w);
    if (lijkt(k)) return true;
    for (const a of ['he', 'hei', 'hoi', 'ok', 'oke']) if (k.startsWith(a) && lijkt(k.slice(a.length))) return true;
    return false;
  }
  const AANLOOP = new Set(['he', 'hee', 'hey', 'hei', 'hoi', 'ok', 'oke', 'okee', 'okay', 'hallo', 'zeg', 'ja', 'nou', 'eh', 'uh']);
  // Geeft de rest van de zin na het wekwoord (mag leeg zijn), of null als er geen wekwoord vooraan staat.
  function naWekwoord(tekst) {
    const woorden = String(tekst || '').trim().split(/\s+/).filter(Boolean);
    let i = 0;
    while (i < woorden.length && i < 2 && AANLOOP.has(klank(woorden[i]).replace(/[^a-z]/g, ''))) i++;
    if (i >= woorden.length) return null;
    let n = 0;
    if (isWek(woorden[i])) n = 1;
    else if (i + 1 < woorden.length && isWek(woorden[i] + woorden[i + 1])) n = 2;
    if (!n) return null;
    return woorden.slice(i + n).join(' ').replace(/^[\s,.!?;:]+/, '').trim();
  }
  // Whisper verzint bij stilte of ruis vaste zinnetjes. Die zijn nooit een opdracht.
  const SPOOK = /^(\W*|ondertiteling.*|ondertiteld.*|bedankt voor het kijken.*|dank u wel voor het kijken.*|tv gelderland.*|\(.*\)|\[.*\]|muziek\W*)$/i;
  function isSpook(tekst) { return SPOOK.test(String(tekst || '').trim()); }

  // Een gesproken ja of nee op een vraag ("Weet u het zeker?"). Een ontkenning ergens in de zin wint altijd ("zeker niet" = nee); ja moet de
  // HELE zin zijn (678/699: "Goed, we gaan eten" is geen ja). Twijfel = null (dan niets doen). "domar" = hoe Whisper "doe maar" soms schrijft.
  const NEE = /\b(nee|neen|nein|niet|geen|nooit|laat maar|laat staan|laat het|annuleer|annuleren|afbreken|stop|wacht|hou op)\b/;
  const BELEEFD = / (hoor|graag|alsjeblieft|alstublieft|dank je|dankjewel|veronica)$/;
  const JA = /^(ja( ja)?( (hoor|graag|zeker|prima|goed|domar|doe( maar| het| dat)?( hoor)?))?|jawel|jazeker|doe (maar|het|dat)( maar| hoor)?|prima|goed|oke|okay|ok|akkoord|zeker|graag)$/;
  function jaNee(tekst) {
    const t = String(tekst || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!t) return null;
    if (/\bwaarom niet\b/.test(t)) return null;
    if (NEE.test(t)) return false;
    let k = t; while (BELEEFD.test(k)) k = k.replace(BELEEFD, '');
    if (JA.test(t) || JA.test(k)) return true;
    return null;
  }

  function nieuw() { return { gesprekTot: 0 }; }
  // 678/648e: begint de zin met het wekwoord van de extensie ("Claude", ook zoals Whisper het schrijft), dan is hij niet voor haar.
  function voorClaude(tekst) {
    const woorden = String(tekst || '').trim().split(/\s+/).filter(Boolean);
    let i = 0; while (i < 2 && i < woorden.length && AANLOOP.has(klank(woorden[i]))) i++;
    return /^klo[dt]e?$/.test(klank(woorden[i] || ''));
  }
  // Wat gebeurt er met een verstane zin? Geeft { doe: 'niets' | 'ja' | 'door', tekst, reden }.
  //  - In een gesprek (groet of antwoord < 30 s geleden): alles gaat door, ook zonder naam.
  //  - Anders alleen met de naam ervoor; alleen de naam = "Ja?" en het gesprek gaat open.
  function besluit(stand, tekst, nu) {
    const t = String(tekst || '').trim();
    if (!t || isSpook(t)) return { doe: 'niets', reden: 'stilte' };
    if (voorClaude(t)) return { doe: 'niets', reden: 'voor Claude' };
    const rest = naWekwoord(t);
    if (rest !== null) {
      stand.gesprekTot = nu + GESPREK_MS;
      return rest ? { doe: 'door', tekst: rest, reden: 'wekwoord' } : { doe: 'ja', reden: 'wekwoord' };
    }
    if (nu < stand.gesprekTot) { stand.gesprekTot = nu + GESPREK_MS; return { doe: 'door', tekst: t, reden: 'gesprek' }; }
    return { doe: 'niets', reden: 'geen wekwoord' };
  }
  function gesprekOpen(stand, nu) { stand.gesprekTot = nu + GESPREK_MS; }
  function gesprekDicht(stand) { stand.gesprekTot = 0; }

  // De spraakdetectie. voeg(samples) geeft een lijst afgeronde uitingen (Float32Array, met 0,5 s stilte ervoor en erna:
  // Whisper mist anders het eerste woord). begint() zegt of er NU gesproken wordt (voor onderbreken).
  function maakVad(opties) {
    const o = Object.assign({ minDrempel: 0.012, start: 4, staart: 800, maxMs: 15000, minMs: 350, voorloop: 300 }, opties || {});
    let vloer = 0.004, bezig = false, luid = 0, stil = 0, buf = [], voor = [], rest = new Float32Array(0);
    const voorFrames = Math.round(o.voorloop / 30), staartFrames = Math.round(o.staart / 30), maxFrames = Math.round(o.maxMs / 30), minFrames = Math.round(o.minMs / 30);
    const pad = new Float32Array(SR / 2);
    function af() {
      const n = buf.length; const lijst = buf; buf = []; bezig = false; luid = 0; stil = 0;
      if (n - staartFrames < minFrames) return null;
      const uit = new Float32Array(pad.length * 2 + n * FRAME);
      let p = pad.length;
      for (const f of lijst) { uit.set(f, p); p += FRAME; }
      return uit;
    }
    function frame(f) {
      let s = 0; for (let i = 0; i < f.length; i++) s += f[i] * f[i];
      const e = Math.sqrt(s / f.length);
      const drempel = Math.max(vloer * 3, o.minDrempel);
      const spraak = e > drempel;
      if (!bezig) {
        if (!spraak) vloer = vloer * 0.95 + e * 0.05;
        voor.push(f); if (voor.length > voorFrames) voor.shift();
        luid = spraak ? luid + 1 : 0;
        if (luid >= o.start) { bezig = true; stil = 0; buf = voor.slice(); voor = []; }
        return null;
      }
      buf.push(f);
      stil = spraak ? 0 : stil + 1;
      if (stil >= staartFrames || buf.length >= maxFrames) return af();
      return null;
    }
    return {
      voeg(samples) {
        const alles = new Float32Array(rest.length + samples.length); alles.set(rest); alles.set(samples, rest.length);
        const uit = []; let i = 0;
        for (; i + FRAME <= alles.length; i += FRAME) { const u = frame(alles.slice(i, i + FRAME)); if (u) uit.push(u); }
        rest = alles.slice(i);
        return uit;
      },
      spreekt() { return bezig; },
      wis() { bezig = false; luid = 0; stil = 0; buf = []; voor = []; rest = new Float32Array(0); },
    };
  }
  // ERDOORHEEN PRATEN. Terwijl ze zelf praat hoort de microfoon ook een restje van haar eigen stem. Dit leert hoe hard dat restje is en
  // zegt 'stil' zodra iemand duidelijk harder praat, zonder te wachten tot de zin af en verstaan is (dat duurde seconden). Was het vals
  // (een deur, een hoest), dan wordt de grens hoger; na drie keer vals houdt hij op tot er weer een echte onderbreking was.
  function maakOnderbreker(opties) {
    const o = Object.assign({ minMs: 150, factor: 2.5, minRms: 0.02, leerMs: 300, hoogstensVals: 3 }, opties || {});
    let factor = o.factor, vals = 0, eigen = 0, praatMs = 0, luidMs = 0, gemeld = false;
    const begin = () => { eigen = 0; praatMs = 0; luidMs = 0; gemeld = false; };
    return {
      // samples op 16 kHz; praat = praat ze zelf op dit moment? Geeft true op het moment dat ze moet zwijgen.
      voeg(samples, praat) {
        if (!praat) { begin(); return false; }
        for (let i = 0; i + FRAME <= samples.length; i += FRAME) {
          let s = 0; for (let j = i; j < i + FRAME; j++) s += samples[j] * samples[j];
          const e = Math.sqrt(s / FRAME); praatMs += 30;
          const drempel = Math.max(o.minRms, eigen * factor);
          if (praatMs > o.leerMs && e > drempel) luidMs += 30;
          else { luidMs = Math.max(0, luidMs - 30); eigen = Math.max(eigen * 0.99, Math.min(e, praatMs > o.leerMs ? drempel : e)); }
          if (!gemeld && vals < o.hoogstensVals && luidMs >= o.minMs) { gemeld = true; return true; }
        }
        return false;
      },
      vals() { vals++; factor *= 1.5; gemeld = false; luidMs = 0; },
      echt() { vals = 0; factor = o.factor; },
      get stand() { return { vals, factor, eigen }; },
    };
  }
  // Van de rate van de microfoon naar 16 kHz (lineair; voor spraak ruim genoeg).
  function naar16k(inv, rate) {
    if (rate === SR) return Float32Array.from(inv);
    const stap = rate / SR; const n = Math.floor(inv.length / stap); const uit = new Float32Array(n);
    for (let i = 0; i < n; i++) { const pos = i * stap; const a = Math.floor(pos); const b = Math.min(a + 1, inv.length - 1); const f = pos - a; uit[i] = inv[a] * (1 - f) + inv[b] * f; }
    return uit;
  }

  const api = { SR, GESPREK_MS, WEK, klank, isWek, naWekwoord, voorClaude, isSpook, jaNee, nieuw, besluit, gesprekOpen, gesprekDicht, maakVad, maakOnderbreker, naar16k };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else wortel.WekLuister = api;
})(typeof window !== 'undefined' ? window : globalThis);
