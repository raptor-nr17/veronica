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
    $('#start').hidden = true; $('#vel').hidden = false;
  }
  function terug() { $('#vel').hidden = true; $('#start').hidden = false; }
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
        lijst.appendChild(li);
      });
      toonVel('Kies een route', [lijst, el('p', 'Een route opent nu nog in de gewone gids.', { class: 'klein' })]);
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
  var DOEN = { routes: routes, plaatsen: plaatsen, hier: hier, download: download, terug: terug };
  document.addEventListener('click', function (e) {
    var k = e.target.closest('[data-knop]');
    if (k && DOEN[k.dataset.knop]) DOEN[k.dataset.knop]();
  });
  window.__lrNieuw = { laad: laad };
})();
