// ===================================================================
// RIJZOOM (416): dichter op de kaart tijdens het rijden -- EEN kern voor alle rijschermen
// ===================================================================
//
// De eigenaar, 13 oktober: "Wat ik bedoelde met die foto is dat het wat meer is ingezoomd en dat geeft je wat meer de
// ervaring van het landschap om je heen". Onderzoek: Cowork (de METHODE van Mapbox, OsmAnd en Organic Maps; geen
// code overgenomen -- OsmAnd is GPL).
//
// Gebruikt door de navigatie van de routebouwer, de dertien vaste routes (public/index.html) en het rijscherm van
// trekker en scooter (public/trekker/trekker-rij.js). EEN kern: een fix in de ene navigatie geldt zo ook voor de
// andere (de les van 86 en 92).
//
// De regels:
//  1. De zoom volgt de snelheid: ongeveer zestig seconden weg vooruit in beeld.
//       z = log2(156543 x cos(lat) x pxVooruit / (v x T)),  v in m/s, T = 60 s, afgerond op 0,25.
//  2. Grenzen per voertuig (GRENZEN), en nooit boven 18.
//  3. De eigen pijl laag in beeld: het midden van de kaart 30% van de kaartmaat VOOR je, langs de (afgevlakte)
//     koers. Onder 7 km/u blijft de laatste koers staan.
//  4. Vlak voor een afslag (binnen 200 m) inzoomen naar 17,5 (auto 17), maar altijd met de afslag plus 100 m
//     erna in beeld. Daarna vanzelf terug.
//  5. Rustig: de snelheid gemiddeld over drie metingen, verschillen onder 0,25 negeren, hoogstens een wijziging per
//     4,5 s, ongeveer 0,1 zoom per seconde, en onder 7 km/u bevroren.
//  6. Zelf gezoomd: tien seconden met rust laten.
//  7. Een schuif "dichterbij of verder" (50-200%): 200% = een zoomstap dichterbij, 50% = een verder.
// DE GETALLEN ZIJN EEN SCHATTING uit het onderzoek. Een proefrit van De eigenaar moet ze bevestigen; ze staan daarom
// los hier bovenaan.
(function (wortel, fabriek) {
  if (typeof module === 'object' && module.exports) module.exports = fabriek();
  else wortel.RijZoom = fabriek();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const T_VOORUIT_S = 60;                 // zoveel seconden weg vooruit in beeld
  // 479 (De eigenaar, 17 oktober: "dichter inzoomen" op het trekker- en scooterscherm): daar 45 s in plaats van 60 s. Langzame
  // voertuigen op smalle wegen: de bocht van nu telt meer dan de weg over een minuut. Gids (auto, fiets) blijft 60 s.
  const T_VOORUIT_PER = { trekker: 45, scooter: 45 };
  const M_PER_PX_Z0 = 156543.03392;       // meter per pixel op zoom 0 aan de evenaar (256-pixeltegels)
  const STAP = 0.25;                      // afronden op een kwart zoom
  const NOOIT_BOVEN = 18;
  const GRENZEN = {                       // [verst, dichtst]
    fietsen: [16.5, 17.5],
    trekker: [16, 17.5],
    scooter: [16, 17.5],
    auto: [15, 17],
  };
  const AFSLAG_M = 200;                   // binnen deze afstand: inzoomen voor de afslag
  const AFSLAG_NA_M = 100;                // en de weg na de afslag ook in beeld
  const AFSLAG_ZOOM = { auto: 17, anders: 17.5 };
  const VOORUIT_DEEL = 0.30;              // het midden zoveel van de kaartmaat voor je: de pijl op ~80%
  const STIL_MS = 7 / 3.6;                // onder 7 km/u: niets bijstellen, koers vasthouden
  const MIDDEL_N = 3;
  const MIN_WIJZIGING = 0.25;
  const WIJZIG_MS = 4500;
  const ZOOM_PER_S = 0.1;
  const MAX_STAP = 0.5;                   // hoogstens een halve zoom per wijziging
  const HAND_PAUZE_MS = 10000;
  const KOERS_ALFA = 0.35;                // afvlakken van de koers (0 = nooit bijwerken, 1 = geen afvlakking)
  const SCHUIF = { min: 50, max: 200, standaard: 100 };

  const rond = (z) => Math.round(z / STAP) * STAP;
  const grenzen = (voertuig) => GRENZEN[voertuig] || GRENZEN.auto;

  // Meters vooruit in beeld op zoom z (de omkering van regel 1).
  function meterInBeeld(z, lat, pxVooruit) {
    return M_PER_PX_Z0 * Math.cos(lat * Math.PI / 180) * pxVooruit / Math.pow(2, z);
  }
  // De zoom waarop `meter` vooruit precies in beeld past.
  function zoomVoorMeter(meter, lat, pxVooruit) {
    return Math.log2(M_PER_PX_Z0 * Math.cos(lat * Math.PI / 180) * pxVooruit / Math.max(1, meter));
  }
  // De schuif: een percentage, 200 = een zoomstap dichterbij.
  function schuifStap(procent) {
    const p = Math.min(SCHUIF.max, Math.max(SCHUIF.min, Number(procent) || SCHUIF.standaard));
    return Math.log2(p / 100);
  }

  // Regel 1, 2, 4 en 7: waar de zoom heen wil. v in m/s; afslagM = afstand tot de volgende afslag (of null).
  function doelZoom(o) {
    const [laag, hoog] = grenzen(o.voertuig);
    const v = Math.max(STIL_MS, Number(o.v) || 0);
    let z = zoomVoorMeter(v * (T_VOORUIT_PER[o.voertuig] || T_VOORUIT_S), o.lat, o.pxVooruit);
    z = Math.min(hoog, Math.max(laag, z));
    if (typeof o.afslagM === 'number' && isFinite(o.afslagM) && o.afslagM >= 0 && o.afslagM <= AFSLAG_M) {
      const dicht = o.voertuig === 'auto' ? AFSLAG_ZOOM.auto : AFSLAG_ZOOM.anders;
      const passend = zoomVoorMeter(o.afslagM + AFSLAG_NA_M, o.lat, o.pxVooruit);   // afslag + 100 m in beeld
      // NAAR BENEDEN afronden: anders valt de weg na de afslag er net buiten.
      const afslagZ = Math.floor(Math.min(dicht, passend) / STAP) * STAP;
      if (afslagZ > z) return Math.min(NOOIT_BOVEN, afslagZ + rond(schuifStap(o.schuif)));
    }
    z += schuifStap(o.schuif);
    return rond(Math.min(NOOIT_BOVEN, z));
  }

  // Regel 3: het midden van de kaart, in PIXELS verschoven langs de koers (0 = noord, met de klok mee). De kaart
  // staat noord-boven: de pijl komt dan aan de kant TEGENOVER de koers te staan.
  function middenVerschuiving(koers, kaartB, kaartH) {
    if (typeof koers !== 'number' || !isFinite(koers)) return { x: 0, y: 0 };
    const r = koers * Math.PI / 180;
    // langs de koers: de maat van de kaart in DIE richting (een breed scherm verschuift opzij verder)
    const maat = Math.abs(Math.sin(r)) * kaartB + Math.abs(Math.cos(r)) * kaartH;
    const d = VOORUIT_DEEL * maat;
    return { x: Math.sin(r) * d, y: -Math.cos(r) * d };
  }

  // Regel 3 en 5 met geheugen: een per rijscherm.
  function maakVolger(opties) {
    const o = opties || {};
    const nu = o.nu || (() => Date.now());
    const s = { snelheden: [], koers: null, zoom: null, laatsteWijziging: -Infinity };
    return {
      // Een GPS-meting. Geeft de gemiddelde snelheid terug (of null zolang er niets is).
      meting(v, koers) {
        if (typeof v === 'number' && isFinite(v) && v >= 0) { s.snelheden.push(v); if (s.snelheden.length > MIDDEL_N) s.snelheden.shift(); }
        const gem = this.snelheid();
        // De koers alleen bij een snelheid van NU boven 7 km/u: stilstaand draait een GPS-koers alle kanten op.
        if (typeof koers === 'number' && isFinite(koers) && typeof v === 'number' && v >= STIL_MS) {
          if (s.koers === null) s.koers = ((koers % 360) + 360) % 360;
          else {
            let d = ((koers - s.koers + 540) % 360) - 180;     // het korte stuk om
            s.koers = (((s.koers + KOERS_ALFA * d) % 360) + 360) % 360;
          }
        }
        return gem;
      },
      snelheid() { return s.snelheden.length ? s.snelheden.reduce((a, b) => a + b, 0) / s.snelheden.length : null; },
      koers() { return s.koers; },
      // De gebruiker zoomde zelf: tien seconden met rust laten, daarna verder vanaf wat hij koos.
      handmatig(huidig) {
        // EEN regel: de volgende wijziging mag pas als de rust voorbij is (de 4,5 s tellen vanaf hier), en dan met
        // een kleine stap.
        s.laatsteWijziging = nu() + HAND_PAUZE_MS - WIJZIG_MS;
        if (typeof huidig === 'number') s.zoom = huidig;
      },
      // De zoom die de kaart NU moet krijgen, of null = niets veranderen.
      volgende(doel, huidig) {
        const t = nu();
        // De eerste keer (het begin van een rit): meteen naar het doel, ook stilstaand -- anders bleef de kaart op
        // de zoom van het plannen staan tot je harder dan 7 km/u reed.
        if (s.zoom === null) { s.zoom = rond(doel); s.laatsteWijziging = t; return s.zoom; }
        const gem = this.snelheid();
        if (gem === null || gem < STIL_MS) return null;                       // bevroren
        const verschil = doel - s.zoom;
        if (Math.abs(verschil) < MIN_WIJZIGING) return null;
        if (t - s.laatsteWijziging < WIJZIG_MS) return null;
        const sinds = isFinite(s.laatsteWijziging) ? (t - s.laatsteWijziging) / 1000 : WIJZIG_MS / 1000;
        const stap = Math.min(MAX_STAP, Math.max(MIN_WIJZIGING, rond(ZOOM_PER_S * sinds)));   // ook na lang stilstaan geen sprong
        s.zoom = rond(s.zoom + Math.sign(verschil) * Math.min(Math.abs(verschil), stap));
        s.laatsteWijziging = t;
        return s.zoom;
      },
      zoom() { return s.zoom; },
    };
  }

  // De schuif onthouden, per toestel (geen account, niets naar buiten).
  const SCHUIF_SLEUTEL = 'ontdek_rijzoom_schuif';
  function leesSchuif(opslag) {
    try { const v = Number((opslag || localStorage).getItem(SCHUIF_SLEUTEL)); return v >= SCHUIF.min && v <= SCHUIF.max ? v : SCHUIF.standaard; } catch (e) { return SCHUIF.standaard; }
  }
  function bewaarSchuif(v, opslag) {
    try { (opslag || localStorage).setItem(SCHUIF_SLEUTEL, String(Math.min(SCHUIF.max, Math.max(SCHUIF.min, Math.round(v))))); } catch (e) { /* geen opslag: alleen deze keer */ }
  }

  return { T_VOORUIT_S, T_VOORUIT_PER, GRENZEN, NOOIT_BOVEN, AFSLAG_M, AFSLAG_NA_M, AFSLAG_ZOOM, VOORUIT_DEEL, STIL_MS, MIDDEL_N,
    MIN_WIJZIGING, WIJZIG_MS, ZOOM_PER_S, MAX_STAP, HAND_PAUZE_MS, SCHUIF, SCHUIF_SLEUTEL,
    rond, meterInBeeld, zoomVoorMeter, schuifStap, doelZoom, middenVerschuiving, maakVolger, leesSchuif, bewaarSchuif };
}));
