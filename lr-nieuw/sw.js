// Luisterroute (proef): "Download voor onderweg". ALLEEN eigen bestanden van deze map. Kaarttegels van OpenStreetMap gaan
// er NOOIT doorheen: vooruit opslaan mag niet volgens het tegelbeleid. De API ook niet (die moet vers zijn).
// Stap 5: ook de VASTE STEM gaat mee (de audiobestanden die data.json noemt), elk bestand apart: lukt er een niet, dan
// leest de telefoon dat verhaal voor en gaat de rest gewoon door. De kern zegt welke bestanden (alleen eenvoudige .m4a in audio/).
importScripts('./kern.js', './voorladen.js');
var OPSLAG = self.LRKern.OPSLAG, VL = self.LRVoorladen;
var BESTANDEN = ['./index.html', './kern.js', './taal.js', './taal-scherm.js', './taal.json', './luisterkeuze.js', './spullen.js', './fotos.js', './rijzoom.js', './speurtocht.js', './vragen.json', './groep.json', './veer.js', './veerpont.json', './voertuig.js', './afslag.js', './onderweg.js', './radarkern.js', './camera.js', './lagen.js', './lagen.json', './wandelroutes.json', './fietsroutes.json', './voorzieningen.js', './langsweg.js', './maxbord.js', './stilstuk.js', './toestemming.js', './opdracht.js', './ov.js', './voorzieningen.json', './instel.js', './maat.js', './anders.js', './klok.js', './rondjes.js', './trekker.js', './kiezen.js', './planner.js', './oud-adres.js', './app.js', './stijl.css', './data.json', './ovlijnen.json',
  './maat-stavoren.json', './net-stavoren.json', './net-ver.json', './laag-stavoren.json', './laag-ver.json', './looptegels.js', './rijtegels.js', './voorladen.js', './maat-streek.json', './net-trekker.json', './vendor/leaflet.js', './vendor/leaflet.css', './vendor/qrcode.js', './manifest.json', './icoon-192.png']
  // 678/616: het wegennet (de lijst staat in voorladen.js)
  .concat(VL.netBestanden().map(function (b) { return './' + b; }));
// 678/616: de vakken van het wandelnet die de pagina noemt. Zes tegelijk; wat er al ligt halen we niet opnieuw (de dag zit in de naam).
function haalVakken(c, vakken, i) {
  if (i >= vakken.length) return Promise.resolve();
  return Promise.all(vakken.slice(i, i + 6).map(function (v) {
    return c.match('./' + v).then(function (hit) { return hit || c.add(new Request('./' + v, { cache: 'reload' })); });
  })).then(function () { return haalVakken(c, vakken, i + 6); });
}
// Vakken van een oudere dag gaan weg: die worden nooit meer gevraagd.
function ruimOudeVakken(c, stempel) {
  if (!stempel) return Promise.resolve();
  return c.keys().then(function (l) {
    return Promise.all(l.filter(function (r) { var m = /\/loop\/([^/]+)\//.exec(new URL(r.url).pathname); return m && m[1] !== stempel; }).map(function (r) { return c.delete(r); }));
  });
}
function eigen(url) {
  var u = new URL(url);
  return u.origin === self.location.origin && u.pathname.indexOf(new URL('./', self.location.href).pathname) === 0;
}
// 678/703: COMPLEET is een opslag waar de pagina in zit: die gaat er bij het bewaren als laatste in (bewaar), of alles tegelijk (download).
var NAAM_RE = /^lr-nieuw-(\d+)$/, BEZIG = OPSLAG + '-bezig';
function compleet(naam) { return caches.open(naam).then(function (c) { return c.match('./index.html'); }).then(function (r) { return !!r; }); }
function padVan(vraag) { return new URL(vraag.url || vraag, self.location.href).href.slice(new URL('./', self.location.href).href.length).split('?')[0]; }
// Wat in een oudere opslag meer lag dan de app zelf (de vaste stem, de vakken van de wandelpaden en de wegen) gaat mee naar de nieuwe.
// Een opname alleen als de nieuwe versie hem nog noemt MET DEZELFDE TEKST (de naam van het bestand verandert niet als het verhaal
// verandert). Vakken van het wandelnet van een oudere dag niet: die worden nooit meer gevraagd.
function stemTeksten(c) {
  return c.match('./data.json').then(function (r) { return r ? r.json() : {}; }).then(function (d) {
    var uit = {}, v = (d.stem && d.stem.verhalen) || {};
    Object.keys(v).forEach(function (k) { var p = self.LRKern.stemPlan(d.stem, k, '').vast; if (p) uit[p] = String(v[k].spreek || ''); });
    return { stem: uit, stempel: d.loop && d.loop.stempel };
  });
}
function zetOver(oud, nieuw) {
  var vast = BESTANDEN.map(function (u) { return u.slice(2); }).concat(['']);
  return Promise.all([stemTeksten(oud), stemTeksten(nieuw), oud.keys()]).then(function (x) {
    var was = x[0], is = x[1];
    return x[2].reduce(function (rij, vraag) {
      var pad = padVan(vraag), loop = /^loop\/([^/]+)\//.exec(pad);
      if (vast.indexOf(pad) >= 0 || (loop && is.stempel && loop[1] !== is.stempel)) return rij;
      if (pad.indexOf('audio/') === 0 && !(pad in is.stem && was.stem[pad] === is.stem[pad])) return rij;
      return rij.then(function () { return nieuw.match(vraag).then(function (al) { return al || oud.match(vraag).then(function (r) { return r && nieuw.put(vraag, r); }); }); });
    }, Promise.resolve());
  });
}
// Een oudere opslag gaat weg: anders antwoordt die zonder bereik met de vorige versie. Eerst gaat over wat daar extra lag.
function ruimOud() {
  return caches.keys().then(function (l) {
    var oud = l.filter(function (n) { return NAAM_RE.test(n) && n !== OPSLAG; });
    return caches.open(OPSLAG).then(function (nieuw) {
      return oud.reduce(function (rij, n) { return rij.then(function () { return caches.open(n).then(function (c) { return zetOver(c, nieuw); }); }).then(function () { return caches.delete(n); }); }, Promise.resolve());
    });
  });
}
// De map zelf ('./') alleen als de server daar de pagina geeft (Pages doet dat).
function haalMap(c) { return fetch('./').then(function (r) { return r.ok ? c.put('./', r) : null; }).catch(function () { return null; }); }
// 678/703: BEWAREN BIJ DE START VAN EEN RIT, zonder geluid en zonder melding. ALLES OF NIETS: eerst alles in een tijdelijke opslag
// (wat de browser al heeft vraagt hij na in plaats van het opnieuw te halen), dan pas omzetten, de pagina als laatste. Valt het bereik
// weg, dan blijft de vorige versie heel staan.
function haalAlles() {
  return caches.delete(BEZIG).then(function () { return caches.open(BEZIG); }).then(function (tmp) {
    return BESTANDEN.reduce(function (rij, u) { return rij.then(function () { return tmp.add(new Request(u, { cache: 'no-cache' })); }); }, Promise.resolve())
      .then(function () { return haalMap(tmp); })
      .then(function () { return caches.open(OPSLAG); })
      .then(function (c) {
        return BESTANDEN.slice(1).concat(['./', BESTANDEN[0]]).reduce(function (rij, u) {
          return rij.then(function () { return tmp.match(u).then(function (r) { return r && c.put(u, r); }); });
        }, Promise.resolve());
      });
  }).then(function () { return caches.delete(BEZIG); }, function (fout) { return caches.delete(BEZIG).then(function () { throw fout; }); });
}
var BEZIG_NU = null;
function bewaar() {
  if (!BEZIG_NU) BEZIG_NU = compleet(OPSLAG).then(function (ja) { return ja || haalAlles(); }).then(ruimOud)
    .then(function () { BEZIG_NU = null; }, function (fout) { BEZIG_NU = null; throw fout; });
  return BEZIG_NU;
}
// een nieuwe worker neemt het meteen over: hij vraagt toch eerst het netwerk
self.addEventListener('install', function () { self.skipWaiting(); });
// 678/801: opnames waarvan de tekst veranderd is (of die niet meer bestaan) gaan weg. Al het andere blijft staan, ook van andere routes.
function ruimOudGeluid(c, was, is) {
  return c.keys().then(function (l) {
    return Promise.all(l.filter(function (r) { var p = padVan(r); return p.indexOf('audio/') === 0 && !(p in is.stem && (!(p in was.stem) || was.stem[p] === is.stem[p])); }).map(function (r) { return c.delete(r); }));
  });
}
// Wat er al ligt (en even groot is) halen we niet opnieuw. Lukt er een niet, dan leest de telefoon dat verhaal voor.
function haalGeluid(c, u, groot, audio) {
  return c.match('./' + u).then(function (hit) { return hit ? hit.blob().then(function (b) { return !groot || b.size === groot; }) : false; }).then(function (heb) {
    return heb || fetch(new Request('./' + u, { cache: 'reload' })).then(function (r) { if (!r.ok) throw new Error('audio'); return c.put('./' + u, r); });
  }).then(function () { audio.goed++; }, function () {});
}
self.addEventListener('message', function (e) {
  if (e.data && e.data.soort === 'bewaar') { e.waitUntil(bewaar().catch(function () { /* de volgende rit nog eens */ })); return; }
  if (!e.data || e.data.soort !== 'download') return;
  // geluid: de bestanden die de pagina wil (van een route, of alles); niets = zonder geluid
  var audio = { goed: 0, van: 0 }, wat = e.data.wat, gevraagd = Array.isArray(e.data.geluid) ? e.data.geluid : null, vakken = VL.schoneVakken(e.data.vakken);
  function meld(klaar) { if (e.source) e.source.postMessage({ soort: 'download', klaar: klaar, audio: audio, wat: wat, zonderGeluid: !gevraagd }); }
  e.waitUntil(caches.open(OPSLAG).then(function (c) {
    return stemTeksten(c).then(function (was) {
      return c.addAll(BESTANDEN.map(function (u) { return new Request(u, { cache: 'reload' }); }))
        .then(function () { return stemTeksten(c); })
        .then(function (is) { return ruimOudGeluid(c, was, is); });
    })
      .then(ruimOud)
      .then(function () { return haalMap(c); })
      .then(function () { return c.match('./data.json'); })
      .then(function (r) { return r ? r.json() : {}; })
      .then(function (d) {
        return ruimOudeVakken(c, d.loop && d.loop.stempel).then(function () { return haalVakken(c, vakken, 0); }).then(function () { return d; });
      })
      .then(function (d) {
        // alleen namen die in data.json staan
        var lijst = self.LRKern.stemBestanden(d.stem).filter(function (u) { return gevraagd && gevraagd.indexOf(u) >= 0; });
        audio.van = lijst.length;
        return Promise.all(lijst.map(function (u) { return haalGeluid(c, u, self.LRKern.stemBytes(d.stem, [u]), audio); }));
      });
  }).then(function () { meld(true); }, function () { meld(false); }));
});
// Eerst het netwerk. 678/703: bij heel zwak bereik bleef openen hangen, dus komt de PAGINA na vier tellen uit de opslag. Een tijdslimiet
// per bestand kan niet: dan krijg je een nieuwe pagina met oude code. Komt de pagina uit de opslag, dan komt alles wat die pagina
// vraagt uit DEZELFDE opslag (`UIT`); komt hij van het net, dan alles van het net, en de opslag alleen als het net echt weigert.
var WACHT_MS = 4000, UIT = {};
// welke opslag is heel? Die van deze versie, anders de nieuwste vorige.
function bron() {
  return caches.keys().then(function (l) {
    var namen = l.filter(function (n) { return NAAM_RE.test(n); }).sort(function (a, b) { return (b === OPSLAG) - (a === OPSLAG) || Number(NAAM_RE.exec(b)[1]) - Number(NAAM_RE.exec(a)[1]); });
    return namen.reduce(function (rij, n) { return rij.then(function (al) { return al || compleet(n).then(function (ja) { return ja ? n : null; }); }); }, Promise.resolve(null));
  });
}
function bewaard(vraag) {
  var zoek = { ignoreSearch: true };
  return bron().then(function (naam) {
    if (!naam) return undefined;
    return caches.open(naam).then(function (c) {
      return c.match(vraag, zoek).then(function (hit) {
        // de map zelf: heeft de server die nooit gegeven, dan is het de pagina
        if (!hit && vraag.mode === 'navigate' && /\/$/.test(new URL(vraag.url).pathname)) return c.match('./index.html', zoek);
        // wat niet bij de app zelf hoort (een opname, een vak) mag ook uit een andere opslag komen; de code nooit
        return hit || (BESTANDEN.indexOf('./' + padVan(vraag)) < 0 ? caches.match(vraag, zoek) : undefined);
      });
    });
  });
}
function pagina(e) {
  var id = e.resultingClientId, net = fetch(e.request);
  return new Promise(function (klaar, mis) {
    var af = false;
    function uit(hit) { if (af) return; af = true; if (id) UIT[id] = true; klaar(hit); }
    var wekker = setTimeout(function () { bewaard(e.request).then(function (hit) { if (hit) uit(hit); }); }, WACHT_MS);
    net.then(function (r) { clearTimeout(wekker); if (!af) { af = true; klaar(r); } }, function () {
      clearTimeout(wekker);
      bewaard(e.request).then(function (hit) { uit(hit || Response.error()); }, mis);
    });
  });
}
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || !eigen(e.request.url)) return;
  if (e.request.mode === 'navigate') { e.respondWith(pagina(e)); return; }
  if (UIT[e.clientId]) { e.respondWith(bewaard(e.request).then(function (hit) { return hit || fetch(e.request); })); return; }
  e.respondWith(fetch(e.request).catch(function () {
    return bewaard(e.request).then(function (hit) { return hit || Response.error(); });
  }));
});
