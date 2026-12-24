// 678/590: je eigen foto's bij een plek. Alleen op dit toestel (IndexedDB), nooit naar een server. Een foto wordt eerst opnieuw getekend
// en kleiner gemaakt: daardoor gaan ook de plek en de tijd eruit die een camera in het bestand zet.
(function (root) {
  'use strict';
  var DB = 'lrnieuw-fotos', VAK = 'fotos', MAX = 60, MAAT = 1600;
  function verhouding(b, h) {   // de langste kant hoogstens MAAT; nooit groter maken
    var s = Math.min(1, MAAT / Math.max(b, h, 1));
    return { b: Math.max(1, Math.round(b * s)), h: Math.max(1, Math.round(h * s)) };
  }
  function schoonNaam(n) { return String(n || '').replace(/[<>\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Onderweg'; }
  function open() {
    return new Promise(function (ja, nee) {
      if (!root.indexedDB) { nee(new Error('geen opslag')); return; }
      var r = root.indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(VAK, { keyPath: 'id' }); };
      r.onsuccess = function () { ja(r.result); }; r.onerror = function () { nee(r.error); };
    });
  }
  function doe(stand, fn) {
    return open().then(function (db) {
      return new Promise(function (ja, nee) {
        var t = db.transaction(VAK, stand), uit = fn(t.objectStore(VAK));
        t.oncomplete = function () { db.close(); ja(uit && 'result' in uit ? uit.result : undefined); };
        t.onerror = t.onabort = function () { db.close(); nee(t.error || new Error('opslag')); };
      });
    });
  }
  function lijst() { return doe('readonly', function (v) { return v.getAll(); }).then(function (l) { return (l || []).filter(function (x) { return x && x.beeld; }).sort(function (a, b) { return b.id - a.id; }); }); }
  function weg(id) { return doe('readwrite', function (v) { v.delete(Number(id)); }); }
  function verklein(bestand) {
    return new Promise(function (ja, nee) {
      if (!bestand || !/^image\//.test(bestand.type || '')) { nee(new Error('geen foto')); return; }
      var url = URL.createObjectURL(bestand), im = new Image();
      im.onload = function () {
        var m = verhouding(im.naturalWidth, im.naturalHeight), c = document.createElement('canvas'); c.width = m.b; c.height = m.h;
        c.getContext('2d').drawImage(im, 0, 0, m.b, m.h); URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) ja(b); else nee(new Error('geen foto')); }, 'image/jpeg', 0.82);
      };
      im.onerror = function () { URL.revokeObjectURL(url); nee(new Error('geen foto')); };
      im.src = url;
    });
  }
  // -> { id, naam }, of een fout 'vol' / 'geen foto' / 'geen opslag'. Bewaart de naam van de plek, geen plek op de kaart en geen tijdstip op de minuut.
  function bewaar(bestand, naam, nu) {
    return lijst().then(function (l) {
      if (l.length >= MAX) throw new Error('vol');
      return verklein(bestand).then(function (b) {
        var id = l.length ? Math.max(nu || Date.now(), l[0].id + 1) : (nu || Date.now()), x = { id: id, naam: schoonNaam(naam), beeld: b };
        return doe('readwrite', function (v) { v.put(x); }).then(function () { return { id: id, naam: x.naam }; });
      });
    });
  }
  var API = { MAX: MAX, MAAT: MAAT, verhouding: verhouding, schoonNaam: schoonNaam, lijst: lijst, weg: weg, bewaar: bewaar };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.LRFotos = API;
})(typeof window !== 'undefined' ? window : globalThis);
