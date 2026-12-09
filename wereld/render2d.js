// 678/295 (punt 10 van docs/vrouwezand-3d-te-doen.md, stap 4): DE 2D-TEKENAAR, naast render3d.js. Hij doet voor het platte beeld wat
// render3d.js voor het schuine beeld doet: de grond tekenen (de stukken van CH x CH tegels, die de pagina maakt) en de omrekening
// tussen wereld (tegels) en scherm (css-pixels) leveren. Alles wat rechtop staat, het water dat leeft, de mist en het weer tekent de
// pagina zelf, met dezelfde tekencode voor 2D en 3D. De pagina vraagt de omrekening via de kijk, en de kijk vraagt het de tekenaar
// die aan staat. Geen klok en geen toeval: dit bestand is alleen voor het oog. Geen extern adres.
(function () {
  'use strict';
  // o: { B, H, CH, diepst: 'rgb(...)', cam() -> {x, y}, maat() -> {VW, VH, TS, dpr}, chunk(cx, cy, mag) -> canvas of null, heeft(cx, cy) -> bool }
  function maak(o) {
    var B = o.B, H = o.H, CH = o.CH, uit = false;
    function m() { return o.maat(); }
    var r = {
      naarScherm: function (x, y) { var c = o.cam(), q = m(); return { x: (x - c.x) * q.TS + q.VW / 2, y: (y - c.y) * q.TS + q.VH / 2 }; },
      naarWereld: function (sx, sy) { var c = o.cam(), q = m(); return { x: (sx - q.VW / 2) / q.TS + c.x, y: (sy - q.VH / 2) / q.TS + c.y }; },
      bereik: function () { var c = o.cam(), q = m(); return { x0: c.x - q.VW / 2 / q.TS, y0: c.y - q.VH / 2 / q.TS, x1: c.x + q.VW / 2 / q.TS, y1: c.y + q.VH / 2 / q.TS }; },
      halfBeeld: function () { var q = m(); return { x: q.VW / q.TS / 2, y: q.VH / q.TS / 2 }; },
      schaal: function () { return m().TS; },
      matrix: function () { var c = o.cam(), q = m(); return [q.TS, 0, 0, q.TS, q.VW / 2 - c.x * q.TS, q.VH / 2 - c.y * q.TS]; },   // css-pixels
      // de grond: de achtergrond (diep water) en de stukken die in beeld zijn. ruim = mag elk stuk dat nog niet bestond meteen maken
      // (bij de eerste beelden); anders hoogstens drie nieuwe per beeld, zodat lopen nooit hapert. Daarna staat het doek in tegels.
      teken: function (ctx, ruim) {
        if (uit) return null;
        var q = m(), dpr = q.dpr, tsd = q.TS * dpr, b = r.bereik();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.fillStyle = o.diepst; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        var cx0 = Math.floor(b.x0 / CH), cy0 = Math.floor(b.y0 / CH), cx1 = Math.floor(b.x1 / CH), cy1 = Math.floor(b.y1 / CH), gebouwd = 0;
        ctx.imageSmoothingEnabled = true;
        for (var cy = cy0; cy <= cy1; cy++) for (var cx = cx0; cx <= cx1; cx++) {
          if (cx < 0 || cy < 0 || cx * CH >= B || cy * CH >= H) continue;
          var bestond = o.heeft(cx, cy), c = o.chunk(cx, cy, bestond || gebouwd < 3 || ruim);
          if (!c) continue;
          if (!bestond) gebouwd++;
          var p = r.naarScherm(cx * CH, cy * CH);
          ctx.drawImage(c, Math.floor(p.x * dpr), Math.floor(p.y * dpr), Math.ceil(CH * tsd) + 1, Math.ceil(CH * tsd) + 1);
        }
        var mx = r.matrix(); ctx.setTransform(mx[0] * dpr, 0, 0, mx[3] * dpr, mx[4] * dpr, mx[5] * dpr);
        return { x0: b.x0, y0: b.y0, x1: b.x1, y1: b.y1, cx0: cx0, cy0: cy0, cx1: cx1, cy1: cy1 };
      },
      info: function () { return { aan: !uit, soort: '2d' }; },
      vrij: function () { uit = true; },
    };
    return r;
  }
  window.Render2D = { maak: maak };
})();
