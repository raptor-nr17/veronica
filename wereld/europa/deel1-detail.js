// europa/deel1-detail.js -- Deel 1 (Friesland) mooier en gedetailleerder, zonder de motor aan te raken: wegen en bosjes erbij op de
// dertien kaarten. Alleen decoratie die het spel niet blokkeert (geen water, geen wal, geen toren): de missies spelen precies zoals
// voorheen, de kaart ziet er alleen vollediger uit. De kaarten zelf staan in oorlog.html; laden.js voegt dit bij het laden toe.
(function () {
  'use strict';
  const E = window.EUROPA_DELEN; if (!E) return;
  E.kaartDetail = {
    'e-stavoren': { weg: [[-24, -0.6, 40, 0.6]], bos: [[10, -4, 22, -2], [28, 14, 38, 16]] },
    'e-hindeloopen': { weg: [[-24, -12, 40, -11]], bos: [[10, -22, 26, -20], [8, 18, 24, 20]] },
    'e-workum': { weg: [[-24, -8, 44, -7]], bos: [[-30, 18, -16, 22]] },
    'e-bolsward': { weg: [[-50, 12, 50, 13]], bos: [[10, 18, 24, 22]] },
    'e-sloten': { weg: [[-36, -1, -6, 1]], bos: [[-34, -22, -20, -20]] },
    'e-sneek': { weg: [[-12, -0.6, 12, 0.6]], bos: [[22, 10, 34, 14]] },
    'e-ijlst': { weg: [[-44, -26, 44, -25]], bos: [[-40, -10, -34, 10]] },
    'e-harlingen': { weg: [[-4, -1, 44, 1]], bos: [[10, -22, 24, -20]] },
    'e-franeker': { weg: [[-16, -0.6, 40, 0.6]], bos: [[18, -24, 30, -22]] },
    'e-dokkum': { weg: [[-50, -9, 50, -8]] },
    'e-leeuwarden': { weg: [[-56, 23, 56, 24]] },
    'e-waddenkust': { weg: [[-40, -3, 40, -2]] },
    'e-afsluitdijk': { weg: [[-64, -0.4, 64, 0.4]] }
  };
})();
