// Stormhaven: de reclamelaag (678/151). Reclame komt ALLEEN in de pauze TUSSEN twee levels -- nooit tijdens een golf,
// nooit naast een knop. Drie standen, de pagina kiest zelf:
//   crazygames  op een spelsite met hun SDK: die laat zelf een midgame-advertentie zien (wij plaatsen niets);
//   adsense     op het eigen domein, alleen met ALLE sloten open (zelfde als de gids): reclame aan in /api/instellingen,
//               een echt ca-pub-id, toestemming van de bezoeker ('ja' onder dezelfde sleutel als de gids) en geen koper;
//               altijd niet-gepersonaliseerd;
//   geen        overal anders. Dit is de standaard: als iets ontbreekt, is er gewoon geen reclame.
(function (wortel) {
  'use strict';
  // Dezelfde sleutels als public/index.html (check_spel.js eist dat ze daar nog zo heten).
  var TOESTEMMING = 'ontdek_stavoren_ads_toestemming';
  var KOOP_SLEUTELS = { licentie: 'ontdek_stavoren_license_key', premium: 'ontdek_stavoren_premium',
    groepSleutel: 'ontdek_groep_sleutel', groepModus: 'ontdek_groep_modus', deellink: 'ontdek_groep_deellink' };

  function lees(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function schrijf(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Wie de gids of de speurtocht kocht, ziet ook hier geen reclame. Alleen LEZEN; de gids blijft eigenaar van zijn sloten.
  function koper() {
    if ((lees(KOOP_SLEUTELS.licentie) || '').trim() && lees(KOOP_SLEUTELS.premium) === 'true') return true;
    if ((lees(KOOP_SLEUTELS.groepSleutel) || '').trim() && lees(KOOP_SLEUTELS.groepModus) === 'groep') return true;
    try { var d = JSON.parse(lees(KOOP_SLEUTELS.deellink) || 'null'); if (d && d.tot && Date.now() <= Number(d.tot)) return true; } catch (e) {}
    return false;
  }

  function crazy() {
    try { return wortel.CrazyGames && wortel.CrazyGames.SDK && wortel.CrazyGames.SDK.ad ? wortel.CrazyGames.SDK : null; } catch (e) { return null; }
  }

  var inst = null, scriptGeladen = false;
  function laadInstellingen() {
    if (inst) return Promise.resolve(inst);
    if (typeof fetch !== 'function') return Promise.resolve(inst = {});
    // 678/349: op een statische site (de speelhal op GitHub Pages) is er geen server: niet vragen, dan ook geen 404 in de console. Zonder
    // instellingen staat de reclame uit -- precies wat het antwoord {} hieronder ook zou geven.
    try { if (/\.github\.io$/i.test(location.hostname)) return Promise.resolve(inst = {}); } catch (e) { /* geen location */ }
    return fetch('/api/instellingen', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (j) { inst = j || {}; return inst; });
  }

  function adsenseClient(i) {
    var c = i && i.adsense && typeof i.adsense.client === 'string' ? i.adsense.client.trim() : '';
    return /^ca-pub-\d{10,20}$/.test(c) ? c : '';
  }

  // Welke stand? Zonder toestemming 'vragen' (alleen als alle andere sloten open zijn), anders 'adsense' of 'geen'.
  function stand() {
    if (crazy()) return Promise.resolve('crazygames');
    return laadInstellingen().then(function (i) {
      // 678/357: reclame IN een spel alleen met spelReclame (pas na toelating tot de H5 Games Ads-beta). Zonder die
      // vlag geen enkel vak in het spel: de reclame staat dan alleen op de portaalpagina's eromheen.
      if (!i || i.reclame !== true || i.spelReclame !== true || !adsenseClient(i) || koper()) return 'geen';
      var t = lees(TOESTEMMING);
      if (t === 'ja') return 'adsense';
      if (t === null) return 'vragen';
      return 'geen';
    });
  }

  function zetToestemming(ja) { schrijf(TOESTEMMING, ja ? 'ja' : 'nee'); }

  function laadAdsense(client) {
    if (scriptGeladen) return;
    scriptGeladen = true;
    (wortel.adsbygoogle = wortel.adsbygoogle || []).requestNonPersonalizedAds = 1;
    var s = document.createElement('script');
    s.async = true;
    s.crossOrigin = 'anonymous';
    s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(client);
    document.head.appendChild(s);
  }

  // Vul het reclamevak van het pauzescherm (een eigen vak, ver van de knoppen). Geeft terug wat er gebeurde.
  function vulPauze(vak) {
    return stand().then(function (st) {
      if (!vak) return st;
      vak.innerHTML = '';
      vak.hidden = true;
      if (st === 'crazygames') {
        return new Promise(function (klaar) {
          try {
            crazy().ad.requestAd('midgame', { adFinished: function () { klaar(st); }, adError: function () { klaar('geen'); }, adStarted: function () {} });
          } catch (e) { klaar('geen'); }
        });
      }
      if (st !== 'adsense') return st;
      var client = adsenseClient(inst), slot = inst.adsense && /^\d{6,20}$/.test(String(inst.adsense.slot || '')) ? String(inst.adsense.slot) : '';
      if (!slot) return 'geen';
      laadAdsense(client);
      var label = document.createElement('div');
      label.className = 'reclameLabel';
      label.textContent = 'Advertentie';
      var ins = document.createElement('ins');
      ins.className = 'adsbygoogle';
      ins.style.display = 'block';
      ins.setAttribute('data-ad-client', client);
      ins.setAttribute('data-ad-slot', slot);
      ins.setAttribute('data-ad-format', 'auto');
      ins.setAttribute('data-full-width-responsive', 'true');
      vak.appendChild(label); vak.appendChild(ins);
      vak.hidden = false;
      try { (wortel.adsbygoogle = wortel.adsbygoogle || []).push({}); } catch (e) {}
      return st;
    });
  }

  // ---- 678/357: DE HAAK VOOR DE H5 GAMES ADS (adBreak), UITGESCHAKELD ----
  // Een spel roept dit aan op een natuurlijk rustpunt TUSSEN twee missies/levels, nooit tijdens het spelen. De belofte
  // lost altijd op (nooit blijft een spel hangen op een advertentie): 'uit' als het niet mag of er geen adBreak is,
  // anders na afloop van de advertentie. Pas aan na toelating tot de beta (spelReclame) EN met de adBreak-functie van
  // Google op de pagina; die laden we hier NIET.
  function tussenMissies(naam) {
    return laadInstellingen().then(function (i) {
      if (!i || i.spelReclame !== true || koper() || typeof wortel.adBreak !== 'function') return 'uit';
      return new Promise(function (klaar) {
        var klaarGemeld = false;
        function af(w) { if (!klaarGemeld) { klaarGemeld = true; klaar(w); } }
        try { wortel.adBreak({ type: 'next', name: String(naam || 'tussen').slice(0, 40), adBreakDone: function () { af('getoond'); } }); }
        catch (e) { af('uit'); }
        setTimeout(function () { af('uit'); }, 15000);
      });
    });
  }

  // ---- 678/382: RECLAME VOOR SPELGELD (beloning) -- ALLEEN als de speler zelf tikt ----
  // aanbod(naam) vraagt of er een beloningsreclame klaarstaat. Antwoord: null (niet mogelijk; dan is er ook GEEN knop) of
  // { bron, toon() }, en toon() lost op met 'bekeken' (de speler heeft hem afgekeken: geef de beloning) of 'niet'.
  // Dezelfde sloten als tussenMissies: spelReclame aan (pas na de goedkeuring van Google), geen koper, en de adBreak-functie van
  // Google op de pagina. Op CrazyGames hun 'rewarded'. Een aanbod is EENMALIG: na toon() is het op.
  // Google eist dat de reclame pas start NA een tik van de speler op een knop die we tonen in beforeReward; zo is het hier ook:
  // aanbod() vraagt alleen, toon() start pas als de pagina het na een tik aanroept.
  function aanbod(naam) {
    var cg = crazy();
    if (cg) return Promise.resolve({ bron: 'crazygames', toon: function () {
      return new Promise(function (k) { try { cg.ad.requestAd('rewarded', { adFinished: function () { k('bekeken'); }, adError: function () { k('niet'); }, adStarted: function () {} }); } catch (e) { k('niet'); } }); } });
    return laadInstellingen().then(function (i) {
      if (!i || i.spelReclame !== true || koper() || typeof wortel.adBreak !== 'function') return null;
      return new Promise(function (klaar) {
        var gemeld = false, uitslag = null, bekeken = false;
        function af(w) { if (!gemeld) { gemeld = true; klaar(w); } }
        function einde(w) { if (uitslag) { var u = uitslag; uitslag = null; u(w); } }
        try {
          wortel.adBreak({ type: 'reward', name: String(naam || 'beloning').slice(0, 40),
            beforeReward: function (showAdFn) {
              af({ bron: 'google', toon: function () { return new Promise(function (k) { uitslag = k; try { showAdFn(); } catch (e) { einde('niet'); } }); } });
            },
            adViewed: function () { bekeken = true; einde('bekeken'); },
            adDismissed: function () { einde('niet'); },
            adBreakDone: function () { af(null); einde(bekeken ? 'bekeken' : 'niet'); } });
        } catch (e) { af(null); }
        setTimeout(function () { af(null); }, 8000);
      });
    });
  }

  // De knop. Hij verschijnt ALLEEN als er echt een reclame klaarstaat (anders blijft het vak leeg en verborgen), en hij doet
  // niets vanzelf. o = { tekst, naam, geef() } -- geef() wordt alleen aangeroepen na 'bekeken'. Geeft het aanbod terug (of null).
  function beloningKnop(vak, o) {
    if (!vak) return Promise.resolve(null);
    vak.innerHTML = ''; vak.hidden = true;
    return aanbod(o && o.naam).then(function (a) {
      if (!a) return null;
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'beloningKnop'; b.textContent = (o && o.tekst) || 'Bekijk een reclame voor een beloning';
      var uitleg = document.createElement('small'); uitleg.textContent = 'Dit is reclame. Je kiest het zelf; het hoeft niet.';
      b.onclick = function () {
        b.disabled = true;
        a.toon().then(function (w) { vak.innerHTML = ''; vak.hidden = true; if (w === 'bekeken' && o && typeof o.geef === 'function') o.geef(); if (o && typeof o.klaar === 'function') o.klaar(w); });
      };
      vak.appendChild(b); vak.appendChild(uitleg); vak.hidden = false;
      return a;
    });
  }

  function leegPauze(vak) { if (vak) { vak.innerHTML = ''; vak.hidden = true; } }

  wortel.SpelReclame = { stand: stand, tussenMissies: tussenMissies, aanbod: aanbod, beloningKnop: beloningKnop, vulPauze: vulPauze, leegPauze: leegPauze, zetToestemming: zetToestemming, koper: koper,
    TOESTEMMING: TOESTEMMING, KOOP_SLEUTELS: KOOP_SLEUTELS, _reset: function () { inst = null; scriptGeladen = false; } };
})(typeof window !== 'undefined' ? window : this);
