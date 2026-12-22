// Luisterroute (proef): het startscherm. Drie grote knoppen en Download voor onderweg.
// Geen toestemmingsvraag voor de eerste tik (locatie pas na "Wat is hier?"), geen advertenties, geen tracker.
(function () {
  'use strict';
  var K = window.LRKern;
  var $ = function (s) { return document.querySelector(s); };
  var data = null;
  var GIDS = 'https://www.luisterroute.com';
  function meld(t) { $('#melding').textContent = t; }
  function el(tag, tekst, attrs) {
    var e = document.createElement(tag);
    if (tekst != null) e.textContent = tekst;
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  function toonVel(kop, kinderen) {
    $('#velKop').textContent = kop;
    var v = $('#velInhoud'); v.replaceChildren.apply(v, kinderen);
    $('#start').hidden = true; $('#vel').hidden = false; window.scrollTo(0, 0);
  }
  function terug() { $('#vel').hidden = true; $('#start').hidden = false; window.scrollTo(0, 0); }
  function laad() {
    if (data) return Promise.resolve(data);
    return fetch('data.json').then(function (r) { if (!r.ok) throw new Error('data'); return r.json(); })
      .then(function (d) { data = d; return d; });
  }
  function routes() {
    laad().then(function (d) {
      var lijst = el('ul', null, { class: 'lijst' });
      d.routes.forEach(function (r) {
        var li = el('li');
        li.appendChild(el('a', r.naam, { href: GIDS + '/r/' + r.slug, rel: 'nofollow' }));
        li.appendChild(el('span', ' ' + r.km + ' km · ' + r.duur + (r.via ? ' · via ' + r.via : ''), { class: 'klein' }));
        if (r.afspelen) li.appendChild(el('button', 'Loop deze route', { class: 'loop', 'data-knop': 'loop', 'data-route': r.code }));
        lijst.appendChild(li);
      });
      toonVel('Kies een route', [lijst, el('p', 'De naam opent de route in de gewone gids. "Loop deze route" speelt hem hier af.', { class: 'klein' })]);
    }, function () { meld('De lijst met routes is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function plaatsen() {
    laad().then(function (d) {
      var lijst = el('ul', null, { class: 'lijst' });
      d.plaatsen.forEach(function (p) {
        var li = el('li');
        li.appendChild(el('a', p.naam, { href: GIDS + '/d/' + p.slug, rel: 'nofollow' }));
        li.appendChild(el('span', ' ' + K.verhalenTekst(p.verhalen), { class: 'klein' }));
        lijst.appendChild(li);
      });
      toonVel('Plaatsen', [lijst]);
    }, function () { meld('De lijst met plaatsen is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function hier() {
    if (!navigator.geolocation) { meld('Deze telefoon kan zijn plek niet doorgeven.'); return; }
    meld('Even kijken waar je bent...');
    navigator.geolocation.getCurrentPosition(function (pos) {
      laad().then(function (d) {
        var beste = K.dichtstbij({ lat: pos.coords.latitude, lon: pos.coords.longitude }, d.plaatsen);
        meld(K.hierZin(beste));
      }, function () { meld('De plaatsen zijn nu niet te laden.'); });
    }, function () {
      meld('Zonder je plek kan ik niet zeggen wat hier is. Je kunt het toestaan in de instellingen van je browser.');
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
  }
  function download() {
    if (!('serviceWorker' in navigator)) { meld('Deze browser kan niets bewaren voor onderweg.'); return; }
    meld('Bezig met bewaren...');
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function (reg) {
      navigator.serviceWorker.addEventListener('message', function op(e) {
        if (!e.data || e.data.soort !== 'download') return;
        navigator.serviceWorker.removeEventListener('message', op);
        meld(e.data.klaar ? 'Bewaard. Het startscherm en de lijsten werken nu ook zonder bereik. De kaart niet: kaarttegels mogen niet vooraf worden bewaard.'
          : 'Bewaren lukte niet. Probeer het nog eens met bereik.');
      });
      reg.active.postMessage({ soort: 'download' });
    }, function () { meld('Bewaren lukte niet in deze browser.'); });
  }
  // ---- Stap 3: een route afspelen. De kern rekent (LRKern.stap), hier staat alleen het scherm. Je plek wordt pas gevraagd
  // na een tik op Start. Een verhaal klinkt alleen als de poortwachter het goedkeurde (met bron); een stop zonder zo'n
  // verhaal toont alleen zijn naam -- liever stil dan een verhaal zonder bron. Afslagen zitten hier nog NIET in: die komen
  // uit de kern van de gewone gids (bouwplan punt 3, "niet opnieuw bedacht").
  var RIT = null;
  function naamVan(s) { return String(s.naam || s.id).split(' — ')[0]; }   // de streep met spaties is een schermetiket
  function loop(code) {
    laad().then(function (d) {
      var r = d.routes.filter(function (x) { return x.code === code; })[0];
      if (!r || !r.afspelen) { meld('Deze route kan hier nog niet worden afgespeeld.'); return; }
      var stops = r.stops.map(function (id) { return d.stops.filter(function (s) { return s.id === id; })[0]; }).filter(Boolean);
      var lijn = K.lijnVan(r.lijn), cum = K.cumulatief(lijn);
      stopRit();
      RIT = { r: r, stops: stops, lijn: lijn, cum: cum, sm: K.stopMeters(lijn, cum, stops), voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null };
      $('#start').hidden = true; $('#vel').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
      $('#ritKop').textContent = r.naam; $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false;
      $('#ritStand').textContent = r.km + ' km, ' + K.verhalenTekst(r.verhalen) + ' met een bron. Tik op Start als je bij het begin bent.';
      tekenKaart();
    }, function () { meld('De route is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function tekenKaart() {
    if (!window.L || !RIT) return;   // zonder Leaflet werkt de rit ook, alleen zonder kaart
    var L = window.L, k = L.map('kaart', { zoomControl: true, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap-bijdragers' }).addTo(k);
    var punten = RIT.lijn.map(function (p) { return [p.lat, p.lon]; });
    L.polyline(punten, { color: '#EEFF00', weight: 7, opacity: 1 }).addTo(k);
    L.polyline(punten, { color: '#0B3D5C', weight: 2, opacity: 1 }).addTo(k);
    RIT.stops.forEach(function (s) {
      L.circleMarker([s.lat, s.lon], { radius: 9, color: '#0B3D5C', weight: 3, fillColor: '#fff', fillOpacity: 1 }).bindTooltip(naamVan(s)).addTo(k);
    });
    k.fitBounds(L.latLngBounds(punten), { padding: [16, 16] });
    RIT.kaart = k;
  }
  function stopRit() {
    if (!RIT) return;
    if (RIT.kijk != null && navigator.geolocation) navigator.geolocation.clearWatch(RIT.kijk);
    if (RIT.kaart) RIT.kaart.remove();
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    RIT = null;
  }
  function ritStart() {
    if (!RIT) return;
    if (!navigator.geolocation) { $('#ritStand').textContent = 'Deze telefoon kan zijn plek niet doorgeven.'; return; }
    $('#ritStand').textContent = 'Even kijken waar je bent...';
    $('[data-knop="ritStart"]').hidden = true;   // eenmaal gestart is de knop klaar; de kaart krijgt de ruimte
    RIT.kijk = navigator.geolocation.watchPosition(function (pos) {
      ritPlek({ lat: pos.coords.latitude, lon: pos.coords.longitude });
    }, function () {
      $('#ritStand').textContent = 'Zonder je plek kan de route niet meelopen. Je kunt het toestaan in de instellingen van je browser.';
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
  }
  function ritPlek(plek) {
    if (!RIT) return;
    var u = K.stap(RIT.lijn, RIT.cum, RIT.sm, RIT.stops, plek, RIT.voortgang, RIT.gehad);
    RIT.voortgang = u.voortgang;
    u.voorbij.forEach(function (id) { RIT.gehad[id] = 'voorbij'; });
    u.bereikt.forEach(function (id) { RIT.gehad[id] = 'bereikt'; });
    if (u.bereikt.length) toonStop(u.bereikt[u.bereikt.length - 1]);
    if (RIT.kaart && window.L) {
      // de kaart volgt je: bij de eerste plek inzoomen op de straat, daarna jou in het midden houden
      if (!RIT.ik) {
        RIT.ik = window.L.circleMarker([plek.lat, plek.lon], { radius: 10, color: '#fff', weight: 3, fillColor: '#1A73E8', fillOpacity: 1 }).addTo(RIT.kaart);
        RIT.kaart.setView([plek.lat, plek.lon], 16, { animate: false });
      } else { RIT.ik.setLatLng([plek.lat, plek.lon]); RIT.kaart.panTo([plek.lat, plek.lon], { animate: false }); }
    }
    var naam = function (id) { var s = RIT.stops.filter(function (x) { return x.id === id; })[0]; return s ? naamVan(s) : id; };
    $('#ritStand').textContent = u.vanRoute ? 'Je bent van de route af (' + K.afstandTekst(u.afstand).replace('op ', '') + ' ernaast).'
      : u.volgende ? 'Volgende stop: ' + naam(u.volgende.id) + ', ' + K.afstandTekst(u.volgende.meter) + '.'
      : 'Je bent bij het eind van de route.';
    RIT.laatste = u;
  }
  function toonStop(id) {
    var s = RIT.stops.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var v = s.verhalen[0];
    $('#ritStop').hidden = false;
    $('#ritStopNaam').textContent = naamVan(s);
    $('#ritStopTekst').textContent = v ? v.tekst : 'Bij deze stop staat nog geen verhaal met een bron.';
    $('#ritStopBron').textContent = v ? 'Bron: ' + v.bron.join(', ') : '';
    $('[data-knop="ritLuister"]').hidden = !v;
    RIT.verhaal = v ? v.tekst : '';
    if (v) luister();
  }
  function luister() {
    if (!RIT || !RIT.verhaal || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(RIT.verhaal); u.lang = 'nl-NL';
    window.speechSynthesis.speak(u);
  }
  function ritTerug() { stopRit(); $('#rit').hidden = true; routes(); }
  var DOEN = { routes: routes, plaatsen: plaatsen, hier: hier, download: download, terug: terug,
    ritStart: ritStart, ritLuister: luister, ritTerug: ritTerug };
  document.addEventListener('click', function (e) {
    var k = e.target.closest('[data-knop]');
    if (k && k.dataset.knop === 'loop') { loop(k.dataset.route); return; }
    if (k && DOEN[k.dataset.knop]) DOEN[k.dataset.knop]();
  });
  window.__lrNieuw = { laad: laad, loop: loop, ritPlek: ritPlek, rit: function () { return RIT; } };
})();
