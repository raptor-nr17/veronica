// 678/439: DE SPELMETING OP DE REKTELEFOONS. ARTEMIS opent een spel met ?meet=1&melden=/spelmeet-uitslag&tel=<label>&sec=<n>
// via adb reverse op een rektelefoon (nooit de F8). Deze module meet de beelden per seconde met requestAnimationFrame (de enige
// meting die op elke telefoon werkt), en als het spel te traag is (de middelste beeldtijd boven 1000/30 ms) zet hij het detail een
// trede lager en meet opnieuw. De uitslag gaat EEN keer terug naar hetzelfde adres (alleen een pad, nooit een andere site), met
// alleen getallen, de naam van de grafische chip en een label: nooit een serienummer, een adres of iets van de speler.
// Een stap die een herlading vraagt (Havenoorlog kiest zijn detail bij het laden) bewaart de eerdere stappen in sessionStorage.
(function () {
  'use strict';
  var Q = new URLSearchParams(location.search);
  var AAN = Q.get('meet') === '1';
  var MELDEN = /^\/[A-Za-z0-9\/_-]{1,60}$/.test(Q.get('melden') || '') ? Q.get('melden') : null;
  var TEL = /^[a-z0-9-]{1,20}$/.test(Q.get('tel') || '') ? Q.get('tel') : 'onbekend';
  var SEC = Math.min(20, Math.max(2, +Q.get('sec') || 8));
  // meetdoel is alleen voor de test (om het lager zetten zeker te zien); ARTEMIS geeft hem niet mee
  var DOEL_FPS = Math.min(1000, Math.max(1, +Q.get('meetdoel') || 30)), INLOOP_MS = 2500, MAX_STAPPEN = 6, OPSLAG = 'spelmeting_stappen';

  function chipVan(gl) {
    try {
      var x = gl && gl.getExtension('WEBGL_debug_renderer_info');
      return String((x && gl.getParameter(x.UNMASKED_RENDERER_WEBGL)) || (gl && gl.getParameter(gl.RENDERER)) || '').slice(0, 80) || null;
    } catch (e) { return null; }
  }
  function procent(l, fr) { return l.length ? Math.round(l[Math.min(l.length - 1, Math.floor(l.length * fr))] * 10) / 10 : null; }
  function vak() {
    var v = document.getElementById('spelMeting');
    if (v) return v;
    v = document.createElement('div'); v.id = 'spelMeting'; v.setAttribute('role', 'status');
    v.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;z-index:100000;background:rgba(15,23,42,.88);color:#fff;padding:12px 14px;' +
      'border-radius:12px;white-space:pre-wrap;font:18px/1.35 system-ui,sans-serif;pointer-events:none';
    document.body.appendChild(v); return v;
  }

  // o = { spel: 'linie-austerlitz', gl: () => WebGL-context, stand: () => 'korte omschrijving van het detail nu',
  //       extra: () => ({ tri, figuren }), verlaag: () => true (lager gezet, meet verder) | 'herlaad' (de pagina laadt zelf opnieuw) | false (kan niet lager),
  //       klaar: (uitslag) => {} }
  function start(o) {
    var U = { tel: TEL, spel: String(o.spel || '').slice(0, 30), chip: null, stappen: [], kanAan: null, klaar: false, fout: null,
      w: innerWidth, h: innerHeight, dpr: Math.round((window.devicePixelRatio || 1) * 100) / 100, geheugen: navigator.deviceMemory || null, kernen: navigator.hardwareConcurrency || null };
    try { var oud = JSON.parse(sessionStorage.getItem(OPSLAG) || 'null'); if (oud && oud.spel === U.spel && Array.isArray(oud.stappen)) U.stappen = oud.stappen.slice(0, MAX_STAPPEN); } catch (e) { }
    try { sessionStorage.removeItem(OPSLAG); } catch (e) { }
    var M = { begin: 0, vorige: 0, tijden: [], gemeld: false };
    function toon() {
      var r = 'Meten: ' + U.spel + '\n' + (U.chip ? 'Chip: ' + U.chip + '\n' : '');
      r += U.stappen.map(function (s) { return s.stand + ': ' + s.fps + ' beelden/s (traagste 10% ' + s.p90 + ' ms)'; }).join('\n');
      if (U.fout) r += '\nFout: ' + U.fout;
      if (U.klaar) r += '\n' + (U.kanAan ? 'Vloeiend op: ' + U.kanAan : 'Ook op het laagste detail onder ' + DOEL_FPS + ' beelden/s');
      vak().textContent = r;
    }
    function meld() {
      if (M.gemeld) return; M.gemeld = true;
      if (o.klaar) try { o.klaar(U); } catch (e) { }
      if (!MELDEN) return;
      try { fetch(MELDEN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(U) }).catch(function () { }); } catch (e) { }
    }
    function af(fout) { if (fout) U.fout = String(fout).slice(0, 120); U.klaar = true; toon(); meld(); }
    function tik(t) {
      if (U.klaar) return;
      requestAnimationFrame(tik);
      if (!U.chip) { U.chip = chipVan(o.gl && o.gl()); if (!U.chip) return; }
      if (!M.begin) { M.begin = t; toon(); return; }
      var verstreken = t - M.begin;
      if (verstreken > INLOOP_MS && M.vorige) M.tijden.push(t - M.vorige);   // eerst inlopen: modellen en schaduwen worden dan gebouwd
      M.vorige = t;
      if (verstreken < INLOOP_MS + SEC * 1000) return;
      var l = M.tijden.slice().sort(function (a, b) { return a - b; }), p50 = procent(l, 0.5);
      var stap = Object.assign({ stand: String(o.stand ? o.stand() : 'standaard').slice(0, 40), beelden: l.length, p50: p50, p90: procent(l, 0.9),
        fps: p50 ? Math.round(1000 / p50) : 0 }, o.extra ? o.extra() : {});
      U.stappen.push(stap);
      if (stap.fps >= DOEL_FPS) { U.kanAan = stap.stand; return af(); }
      if (U.stappen.length >= MAX_STAPPEN) return af();
      var v = false;
      try { v = o.verlaag ? o.verlaag() : false; } catch (e) { return af('lager zetten lukte niet'); }
      if (v === 'herlaad') { try { sessionStorage.setItem(OPSLAG, JSON.stringify({ spel: U.spel, stappen: U.stappen })); } catch (e) { return af('kon de stappen niet bewaren'); } toon(); return; }
      if (!v) return af();
      M.begin = 0; M.vorige = 0; M.tijden = []; toon();
    }
    requestAnimationFrame(tik);
    return { uitslag: function () { return U; }, fout: af };
  }
  window.SpelMeting = { AAN: AAN, TEL: TEL, SEC: SEC, DOEL_FPS: DOEL_FPS, Q: Q, start: start };
})();
