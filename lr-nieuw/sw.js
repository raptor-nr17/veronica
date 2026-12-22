// Luisterroute (proef): "Download voor onderweg". ALLEEN eigen bestanden van deze map. Kaarttegels van OpenStreetMap gaan
// er NOOIT doorheen: vooruit opslaan mag niet volgens het tegelbeleid. De API ook niet (die moet vers zijn).
var OPSLAG = 'lr-nieuw-3';
var BESTANDEN = ['./index.html', './kern.js', './maat.js', './planner.js', './app.js', './stijl.css', './data.json',
  './maat-stavoren.json', './net-stavoren.json', './vendor/leaflet.js', './vendor/leaflet.css'];
function eigen(url) {
  var u = new URL(url);
  return u.origin === self.location.origin && u.pathname.indexOf(new URL('./', self.location.href).pathname) === 0;
}
self.addEventListener('message', function (e) {
  if (!e.data || e.data.soort !== 'download') return;
  e.waitUntil(caches.open(OPSLAG).then(function (c) {
    return c.addAll(BESTANDEN.map(function (u) { return new Request(u, { cache: 'reload' }); }))
      // Een oudere opslag gaat weg: anders antwoordt die zonder bereik met de vorige versie.
      .then(function () { return caches.keys(); })
      .then(function (l) { return Promise.all(l.filter(function (n) { return n.indexOf('lr-nieuw-') === 0 && n !== OPSLAG; }).map(function (n) { return caches.delete(n); })); })
      // De map zelf ('./') alleen als de server daar de pagina geeft (Pages doet dat).
      .then(function () { return fetch('./').then(function (r) { return r.ok ? c.put('./', r) : null; }).catch(function () { return null; }); });
  }).then(function () { e.source && e.source.postMessage({ soort: 'download', klaar: true }); },
    function () { e.source && e.source.postMessage({ soort: 'download', klaar: false }); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || !eigen(e.request.url)) return;
  e.respondWith(fetch(e.request).catch(function () {
    return caches.match(e.request, { ignoreSearch: true }).then(function (hit) { return hit || Response.error(); });
  }));
});
