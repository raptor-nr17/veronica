// 678/298 (punt 13 van docs/vrouwezand-3d-te-doen.md, stap 10): DE STANDEN VAN 3D. Drie standen (laag, midden, hoog) en wat elke stand
// doet; welke stand een chip bij het laden hoogstens krijgt (de chiptabel); en de regelaar die tijdens het spelen meet hoe lang een beeld
// duurt: snel omlaag als het hapert, langzaam omhoog als het lang vlot gaat, nooit boven het plafond (de chip, of wat de speler koos) en
// nooit vanzelf naar 2D. Alleen rekenwerk: geen klok (de pagina geeft de duur van een beeld), geen toeval, geen scherm, geen adres.
(function (wortel) {
  'use strict';
  var STANDEN = ['laag', 'midden', 'hoog'];
  // 678/315 (gemeten op een Chromebook met een Intel UHD: 19 beelden/s in het volle dorp, en lager dan laag kon niet): een stand
  // ONDER laag. Minder dan een pixel per css-pixel, geen schaduw, minder ver kijken. Alleen de regelaar komt daar, en alleen als de
  // pagina hem die bodem geeft (bodem: 'licht'); de speler kiest hem niet, en de drie standen hierboven blijven wat ze waren.
  var ALLE = ['licht'].concat(STANDEN);
  // scherpte = hoogstens zoveel pixels per css-pixel; schaduw = de maat van de schaduwkaart (0 = geen schaduw); zicht = hoe ver de mist ligt
  var INSTEL = {
    licht: { scherpte: 0.7, schaduw: 0, zicht: 0.6 },
    laag: { scherpte: 1, schaduw: 0, zicht: 0.8 },
    midden: { scherpte: 1.25, schaduw: 1024, zicht: 1 },
    hoog: { scherpte: 2, schaduw: 2048, zicht: 1.1 },
  };
  // De chiptabel: de eerste regel die past, wint. Gemeten op het rek (9 december, proef3d.html): de Mali-G76 en de Mali-G57 halen
  // 60 beelden/s op scherpte 2 -- maar dat was de kale proef, niet de wereld met modellen, dus starten ze op midden en mogen ze zelf
  // omhoog als het vlot gaat. Een rekenaar zonder grafische chip (SwiftShader, llvmpipe) en oude chips: laag. Onbekend: midden.
  var CHIPS = [
    [/swiftshader|llvmpipe|softpipe|software|microsoft basic/i, 'laag'],
    [/mali-[0-9]{3}\b|mali-t[0-9]|powervr|sgx|videocore|adreno[^0-9]{0,12}[1-4][0-9]{2}\b/i, 'laag'],
    [/mali-g[1-9][0-9]|adreno[^0-9]{0,12}5[0-9]{2}\b|intel|xe graphics/i, 'midden'],
    [/adreno[^0-9]{0,12}[6-9][0-9]{2}\b|apple|immortalis|xclipse|nvidia|geforce|radeon|rtx|quadro/i, 'hoog'],
  ];
  function nummer(st) { var i = ALLE.indexOf(st); return i < 0 ? 2 : i; }
  function chipStand(chip) {
    var c = String(chip || '');
    for (var i = 0; i < CHIPS.length; i++) if (CHIPS[i][0].test(c)) return CHIPS[i][1];
    return 'midden';
  }
  // De regelaar. Hij telt beelden, geen seconden. De eerste WACHT beelden tellen niet (dan worden de eerste stukken grond gebouwd);
  // daarna per RAAM beelden: het traagste tiende boven TRAAG ms = meteen een stand omlaag (de korte proef bij het laden is precies dit,
  // de eerste ramen); onder VLOT ms = een goed raam, en pas na OMHOOG goede ramen op rij een stand omhoog. Na elke daling duurt dat
  // twee keer zo lang (hoogstens MAX_OMHOOG ramen), zodat hij niet op en neer blijft springen.
  var WACHT = 20, RAAM = 30, TRAAG = 28, VLOT = 15, OMHOOG = 60, MAX_OMHOOG = 480;
  function traagsteTiende(lijst) { var l = lijst.slice().sort(function (a, b) { return a - b; }); return l[Math.min(l.length - 1, Math.floor(l.length * 0.9))]; }
  function regelaar(o) {
    o = o || {};
    var bodem = o.bodem === 'licht' ? 0 : 1, plafond = Math.max(bodem, nummer(o.plafond || 'hoog')), stand = Math.max(bodem, Math.min(nummer(o.start || ALLE[plafond]), plafond));
    var raam = [], goed = 0, omhoog = OMHOOG, beelden = 0, rustTot = WACHT, dalingen = 0;
    function verander(n) { stand = n; raam = []; goed = 0; rustTot = beelden + WACHT; return ALLE[stand]; }
    return {
      stand: function () { return ALLE[stand]; },
      plafond: function () { return ALLE[plafond]; },
      info: function () { return { stand: ALLE[stand], plafond: ALLE[plafond], goed: goed, omhoog: omhoog, dalingen: dalingen }; },
      // de duur van een beeld in ms; geeft de nieuwe stand als die verandert, anders null
      meet: function (ms) {
        beelden++;
        if (!(ms > 0) || beelden <= rustTot) return null;
        raam.push(ms); if (raam.length < RAAM) return null;
        var t = traagsteTiende(raam); raam = [];
        if (t > TRAAG) { goed = 0; if (stand > bodem) { dalingen++; omhoog = Math.min(MAX_OMHOOG, omhoog * 2); return verander(stand - 1); } return null; }
        if (t < VLOT) { goed++; if (goed >= omhoog && stand < plafond) return verander(stand + 1); } else goed = 0;
        return null;
      },
      // de speler kiest: dat wordt het plafond en meteen de stand (een keuze van een mens gaat voor de meting)
      kies: function (st) { plafond = Math.max(bodem, nummer(st)); omhoog = OMHOOG; return verander(plafond); },
    };
  }
  var api = { STANDEN: STANDEN, ALLE: ALLE, INSTEL: INSTEL, chipStand: chipStand, regelaar: regelaar,
    GRENZEN: { WACHT: WACHT, RAAM: RAAM, TRAAG: TRAAG, VLOT: VLOT, OMHOOG: OMHOOG, MAX_OMHOOG: MAX_OMHOOG } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else wortel.Standen3D = api;
})(this);
