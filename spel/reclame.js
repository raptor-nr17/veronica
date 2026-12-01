// Voorbeeldversie: hier staat geen reclame. De echte reclamelaag draait alleen op het eigen domein van het spel.
(function (w) {
  'use strict';
  var geen = function () { return Promise.resolve('geen'); };
  w.SpelReclame = { stand: geen, vulPauze: geen, leegPauze: function (v) { if (v) { v.innerHTML = ''; v.hidden = true; } }, zetToestemming: function () {}, koper: function () { return false; } };
})(window);
