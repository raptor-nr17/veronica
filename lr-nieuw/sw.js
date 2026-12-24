// Luisterroute (proef): "Download voor onderweg". ALLEEN eigen bestanden van deze map. Kaarttegels van OpenStreetMap gaan
// er NOOIT doorheen: vooruit opslaan mag niet volgens het tegelbeleid. De API ook niet (die moet vers zijn).
// Stap 5: ook de VASTE STEM gaat mee (de audiobestanden die data.json noemt), elk bestand apart: lukt er een niet, dan
// leest de telefoon dat verhaal voor en gaat de rest gewoon door. De kern zegt welke bestanden (alleen eenvoudige .m4a in audio/).
importScripts('./kern.js');
var OPSLAG = 'lr-nieuw-32';
var BESTANDEN = ['./index.html', './kern.js', './taal.js', './taal-scherm.js', './taal.json', './luisterkeuze.js', './spullen.js', './fotos.js', './rijzoom.js', './speurtocht.js', './vragen.json', './groep.json', './veer.js', './veerpont.json', './voertuig.js', './afslag.js', './onderweg.js', './lagen.js', './lagen.json', './wandelroutes.json', './fietsroutes.json', './voorzieningen.js', './ov.js', './voorzieningen.json', './instel.js', './maat.js', './rondjes.js', './trekker.js', './planner.js', './app.js', './stijl.css', './data.json', './ovlijnen.json',
  './maat-stavoren.json', './net-stavoren.json', './net-ver.json', './looptegels.js', './maat-streek.json', './net-trekker.json', './vendor/leaflet.js', './vendor/leaflet.css', './vendor/qrcode.js', './manifest.json', './icoon-192.png'];
function eigen(url) {
  var u = new URL(url);
  return u.origin === self.location.origin && u.pathname.indexOf(new URL('./', self.location.href).pathname) === 0;
}
self.addEventListener('message', function (e) {
  if (!e.data || e.data.soort !== 'download') return;
  var audio = { goed: 0, van: 0 };
  e.waitUntil(caches.open(OPSLAG).then(function (c) {
    return c.addAll(BESTANDEN.map(function (u) { return new Request(u, { cache: 'reload' }); }))
      // Een oudere opslag gaat weg: anders antwoordt die zonder bereik met de vorige versie.
      .then(function () { return caches.keys(); })
      .then(function (l) { return Promise.all(l.filter(function (n) { return n.indexOf('lr-nieuw-') === 0 && n !== OPSLAG; }).map(function (n) { return caches.delete(n); })); })
      // De map zelf ('./') alleen als de server daar de pagina geeft (Pages doet dat).
      .then(function () { return fetch('./').then(function (r) { return r.ok ? c.put('./', r) : null; }).catch(function () { return null; }); })
      .then(function () { return c.match('./data.json'); })
      .then(function (r) { return r ? r.json() : {}; })
      .then(function (d) {
        var lijst = self.LRKern.stemBestanden(d.stem);
        audio.van = lijst.length;
        return Promise.all(lijst.map(function (u) {
          return fetch(new Request('./' + u, { cache: 'reload' }))
            .then(function (r) { if (!r.ok) throw new Error('audio'); return c.put('./' + u, r); })
            .then(function () { audio.goed++; }, function () { /* dit verhaal leest de telefoon voor */ });
        }));
      });
  }).then(function () { e.source && e.source.postMessage({ soort: 'download', klaar: true, audio: audio }); },
    function () { e.source && e.source.postMessage({ soort: 'download', klaar: false, audio: audio }); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || !eigen(e.request.url)) return;
  e.respondWith(fetch(e.request).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || Response.error(); });
  }));
});
