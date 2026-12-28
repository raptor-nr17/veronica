// Luisterroute (proef): eerst het voertuig (678/561), dan het startscherm met alleen wat bij dat voertuig hoort.
// Geen toestemmingsvraag voor de eerste tik (locatie pas na "Wat is hier?"), geen advertenties, geen tracker.
(function () {
  'use strict';
  var K = window.LRKern, V = window.LRVoertuig;
  var voertuigNu = '';   // lopen, fiets, auto, boot of trekker; leeg = nog niet gekozen
  function vNu() { return V.voertuig(voertuigNu); }
  var $ = function (s) { return document.querySelector(s); };
  var data = null;
  var GIDS = 'https://luisterroute.com';
  function meld(t) { $('#melding').textContent = t; }
  // 678/620: een laag die er bij een andere bouw naast staat mag hier meeluisteren. In de proef is er geen: dan doet dit niets.
  function haak(wat, x) { var h = window.__lrHaak; if (h && h[wat]) { try { h[wat](x); } catch (e) { /* die laag houdt de gids nooit tegen */ } } }
  function el(tag, tekst, attrs) {
    var e = document.createElement(tag);
    if (tekst != null) e.textContent = tekst;
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    return e;
  }
  // 678/627: GEWEIGERD. Zei je nee tegen je plek, de microfoon of de camera, dan staat onder die zin hoe je het weer aanzet (toestemming.js): dicht, een
  // tik opent het. Er is er hooguit een. `nog` = een knop om het opnieuw te proberen, alleen waar geen andere knop dat al doet.
  var TOE = window.LRToestemming, toeVak = null;
  // 678/637: op een laptop of een Chromebook is het geen telefoon
  function opDit(z) { return TOE.toestel(navigator.userAgent, navigator.maxTouchPoints) !== 'computer' ? z : z.replace('van je telefoon', 'van dit apparaat').replace('Je telefoon', 'Dit apparaat'); }
  function uitlegWeg() { if (toeVak) toeVak.remove(); toeVak = null; }
  function uitlegAan(onder, wat, nog) {
    uitlegWeg();
    var op = TOE.toestel(navigator.userAgent, navigator.maxTouchPoints), v = el('details', null, { class: 'toe', 'data-toe': wat }), l = el('ol');
    v.appendChild(el('summary', TOE.WAT[wat].kop));
    TOE.stappen(wat, op).forEach(function (z) { l.appendChild(el('li', z)); });
    v.appendChild(l); v.appendChild(el('p', TOE.nogNiet(wat, op)));
    if (nog) { var b = el('button', 'Probeer het nog eens', { type: 'button', class: 'download' }); b.addEventListener('click', function () { uitlegWeg(); nog(); }); v.appendChild(b); }
    onder.insertAdjacentElement('afterend', v); toeVak = v;
  }
  // De plek lukte niet: bij nee de uitleg eronder. Vindt de telefoon hem alleen nu niet, dan helpt die uitleg niet.
  function plekMis(fout, onder, nog) { if (TOE.geweigerd('plek', fout)) uitlegAan(onder, 'plek', nog); }
  // velTerug: waar Terug heen gaat. Leeg = het startscherm; een pagina zet hier de lijst waar je vandaan kwam.
  var velTerug = null;
  // 678/578: de taal. De app maakt Nederlandse zinnen; taal-scherm.js zet ze om. Een verhaal heeft zijn eigen vertaling (of niet): we
  // onthouden van elke tekst in welke taal hij staat, want de stem moet diezelfde taal spreken.
  var TL = window.LRTaalScherm, TEKSTTAAL = {}, ALLEEN_NL = 'Dit verhaal is er nog alleen in het Nederlands.';
  function inTaal(v) { var x = window.LRTaal.verhaal(v, TL.taal()); TEKSTTAAL[x.tekst] = x.taal; return x; }
  // 678/629: een bron die een webadres is staat er als de naam van de site, met het hele adres als link eronder: een regel van tachtig tekens leest niemand.
  var WEB_RE = /^https?:\/\/(?:www\.)?([^\/\s]+)\S*$/;
  function bronDelen(l) {
    var uit = ['Bron: '];
    l.forEach(function (b, i) {
      var m = WEB_RE.exec(b); if (i) uit.push(', ');
      uit.push(m ? el('a', m[1], { href: b, target: '_blank', rel: 'noopener noreferrer', 'data-eigen': '' }) : el('span', TL.zin(b), { 'data-eigen': '' }));
    });
    return uit;
  }
  function bronP(l) { var p = el('p', null, { class: 'klein bron' }); p.replaceChildren.apply(p, bronDelen(l)); return p; }
  function eigenTekst(e, x) { e.setAttribute('data-eigen', ''); e.setAttribute('lang', x.taal); e.textContent = x.tekst; return e; }
  function toonVel(kop, kinderen, terugNaar, blijf) {
    $('#velKop').textContent = kop;
    var v = $('#velInhoud'); v.replaceChildren.apply(v, kinderen);
    $('#vel').classList.remove('afdruk');
    velTerug = terugNaar || null;
    if (HIER.kaart) hierWeg();
    $('#start').hidden = true; $('#hier').hidden = true; $('#vel').hidden = false; if (RIT && RIT.loopt) $('#rit').hidden = true;
    if (!blijf) window.scrollTo(0, 0);
  }
  function terug() {
    var naar = velTerug, rit = !!(RIT && RIT.loopt) && !(PAG && PAG.klonk); velTerug = null; PAG = null;
    if (!rit) stil();   // kwam je hier uit een lopende rit, dan praat die door
    if (naar) { naar(); return; }
    $('#vel').hidden = true; $('#start').hidden = false; window.scrollTo(0, 0);
  }
  function laad() {
    if (data) return Promise.resolve(data);
    // 678/629: een keer ophalen, ook als twee schermen er tegelijk om vragen. Met twee verzoeken kwam het tweede soms eerst, en dan was de lijst met plaatsen nog leeg.
    if (!laad.bezig) laad.bezig = fetch('data.json').then(function (r) { if (!r.ok) throw new Error('data'); return r.json(); })
      .then(function (d) { data = d; laad.bezig = null; return d; }, function (f) { laad.bezig = null; throw f; });
    return laad.bezig;
  }
  function routes() {
    laad().then(function (d) {
      var lijst = el('ul', null, { class: 'lijst' });
      d.routes.filter(function (r) { return V.routeBij(voertuigNu, r.code); }).forEach(function (r) {
        var li = el('li');
        li.appendChild(el('button', r.naam, { class: 'naam', 'data-knop': 'pagina', 'data-soort': 'r', 'data-slug': r.slug }));
        li.appendChild(el('span', r.km + ' km' + (r.duur ? ' · ' + r.duur : '') + (r.via ? ' · via ' + r.via : ''), { class: 'klein' }));
        if (r.afspelen) li.appendChild(el('button', 'Start deze route', { class: 'loop', 'data-knop': 'loop', 'data-route': r.code }));
        else if (r.code === 'VEER') li.appendChild(el('button', 'Start de overtocht', { class: 'loop', 'data-knop': 'veerpont' }));
        lijst.appendChild(li);
      });
      toonVel(vNu().routesKnop, [lijst, el('p', 'Tik op de naam voor de verhalen en de bronnen. "Start deze route" speelt hem hier af.', { class: 'klein' })]);
    }, function () { meld('De lijst met routes is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function plaatsen() {
    laad().then(function (d) {
      var lijst = el('ul', null, { class: 'lijst' });
      d.plaatsen.forEach(function (p) {
        var li = el('li');
        li.appendChild(el('button', p.naam, { class: 'naam', 'data-knop': 'pagina', 'data-soort': 'd', 'data-slug': p.slug }));
        li.appendChild(el('span', p.metBron ? K.verhalenTekst(p.metBron) + ' met een bron' : 'nog geen verhaal met een bron', { class: 'klein' }));
        lijst.appendChild(li);
      });
      toonVel('Plaatsen', [lijst]);
    }, function () { meld('De lijst met plaatsen is nu niet te laden. Probeer het zo nog eens.'); });
  }
  // 678/598: wat er verder over je plek te zeggen is: het natuurgebied, de rijksmonumenten dichtbij en de zon. Alleen velden uit open registers.
  var HIER_MONUMENT_M = 300, HIER_MONUMENTEN = 3, HIER_PAD_M = 150;
  function hierMeer(p) {
    laagData().then(function (d) {
      var v = $('#hierMeer'); v.textContent = '';
      LA.natuurBij(d, p).forEach(function (n) { var e = el('p', 'Je bent in natuurgebied '); e.appendChild(el('b', n, { 'data-eigen': '', lang: 'nl' })); v.appendChild(e); });
      var m = LA.monumentenBij(d, p, HIER_MONUMENT_M, HIER_MONUMENTEN);
      if (m.length) {
        v.appendChild(el('h3', 'Rijksmonumenten dichtbij')); var l = el('ul');
        m.forEach(function (x) {
          var li = el('li'), a = el('a', x.naam || 'Rijksmonument ' + x.nummer + ' (op ' + x.meter + ' meter)', { href: 'https://monumentenregister.cultureelerfgoed.nl/monumenten/' + x.nummer, target: '_blank', rel: 'noopener nofollow' });
          if (x.naam) { a.setAttribute('data-eigen', ''); a.setAttribute('lang', 'nl'); }
          li.appendChild(a); li.appendChild(el('span', K.afstandTekst(x.meter))); l.appendChild(li);
        });
        v.appendChild(l); v.appendChild(el('p', d.bronnen.monumenten, { class: 'klein', 'data-eigen': '', lang: 'nl' }));
      }
      var z = LA.zon(window.Trekkerroute.isDag, p, Date.now());
      if (z) {
        var u = new Date(z.ms), tijd = u.getHours() + ':' + ('0' + u.getMinutes()).slice(-2);
        v.appendChild(el('p', z.onder ? 'De zon gaat hier onder om ' + tijd + '.' : 'De zon komt hier op om ' + tijd + '.'));
      }
      v.hidden = false;
      var fiets = voertuigNu === 'fiets';
      if (voertuigNu === 'lopen' || fiets) (fiets ? fietsData() : wandelData()).then(function (d) {   // 678/601 en 608: te voet de bekende wandelpaden, op de fiets de fietsroutes
        var n = LA.padenBij(fiets ? d.fiets : d.wandel, p, HIER_PAD_M); if (!n.length) return;
        var e = el('p', fiets ? (n.length > 1 ? 'Bekende fietsroutes hier: ' : 'Bekende fietsroute hier: ') : n.length > 1 ? 'Bekende wandelpaden hier: ' : 'Bekend wandelpad hier: '); e.appendChild(el('b', n.join(', '), { 'data-eigen': '', lang: 'nl' })); v.insertBefore(e, v.firstChild);
      }, function () { /* zonder dat bestand noemen we ze niet */ });
    }, function () { /* zonder het bestand blijft het bij de plaats */ });
  }
  // 678/599: "Wat is hier?" is een eigen scherm met een kaart. De stippen zijn de plekken met een verhaal; je plek vragen we pas na de tik op de knop, en
  // zonder je plek werkt de kaart ook.
  var HIER = { kaart: null, punten: [], stop: null, stippen: [] };
  function hierMeld(t) { uitlegWeg(); $('#hierZin').textContent = t; $('#hierKnop').hidden = true; }
  function hier() {
    naarScherm('#hier'); $('#hierMeer').hidden = true; $('#hierVerhaal').hidden = true; HIER.stop = null; laagKnoppen();
    laad().then(hierTeken, function () { hierMeld('De plaatsen zijn nu niet te laden.'); });
    if (!navigator.geolocation) { hierMeld('Deze telefoon kan zijn plek niet doorgeven.'); return; }
    hierMeld('Even kijken waar je bent...');
    navigator.geolocation.getCurrentPosition(function (pos) {
      var p = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      onthoudPlek(p.lat, p.lon);
      hierMeer(p);
      laad().then(function (d) {
        var beste = K.dichtstbij(p, d.plaatsen);
        hierMeld(K.hierZin(beste)); hierIk(p, beste);
        // Een antwoord zonder vervolg is een dood eind: is de plaats in de buurt, dan staat er een knop naar zijn pagina.
        if (beste && beste.meter <= K.VER_WEG_M && beste.plaats.slug) {
          var k = $('#hierKnop'); k.textContent = 'Bekijk ' + beste.plaats.naam; k.setAttribute('data-slug', beste.plaats.slug); k.hidden = false;
        }
      }, function () { /* gemeld door de kaart hierboven */ });
    }, function (fout) {
      hierMeld('Zonder je plek kan ik niet zeggen wat hier is.'); plekMis(fout, $('#hierZin'), hier);
    }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 });
  }
  function hierTeken(d) {
    HIER.punten = K.kaartPunten(d.stops, magVerhaal); HIER.stippen = [];
    $('#hierUitleg').hidden = !window.L; $('#hierKaart').hidden = !window.L;
    if (!window.L) { geenKaart($('#hierKaart')); return; }
    if (HIER.kaart) HIER.kaart.remove();
    var L = window.L, k = L.map('hierKaart', { zoomSnap: 0.5 }), m = d.plaatsen.filter(function (q) { return q.slug === 'stavoren'; })[0] || d.plaatsen[0];
    kaartGrond(k, '© OpenStreetMap-bijdragers'); laagOp(k);
    k.attributionControl.setPrefix(false); k.setView([m.lat, m.lon], 13);
    HIER.punten.forEach(function (p, i) {
      var s = L.marker([speldVan(p.stop).lat, speldVan(p.stop).lon], { icon: L.divIcon({ className: 'hierStip', html: '<span></span>', iconSize: [44, 44], iconAnchor: [22, 22] }), title: naamVan(p.stop), alt: naamVan(p.stop), keyboard: true });
      s.on('click', function () { hierKies(i); }); s.addTo(k); HIER.stippen.push(s);
    });
    HIER.kaart = k;
  }
  // Jouw plek op de kaart. Ben je ver van alles, dan blijft de kaart bij Stavoren staan: een lege kaart zegt niets.
  function hierIk(p, beste) {
    if (!HIER.kaart) return;
    window.L.circleMarker([p.lat, p.lon], { radius: 10, color: '#fff', weight: 3, fillColor: '#1A73E8', fillOpacity: 1, interactive: false }).addTo(HIER.kaart);
    if (beste && beste.meter <= K.VER_WEG_M) HIER.kaart.setView([p.lat, p.lon], 14, { animate: false });
  }
  function hierKies(i) {
    var p = HIER.punten[i], v = $('#hierVerhaal'); if (!p) return;
    stil(); HIER.stop = p;
    // Stippen die op elkaar liggen zijn met een vinger niet los te raken: dan kijkt de kaart dichterbij, met deze stip in het midden.
    var k = HIER.kaart, sp = speldVan(p.stop), hier = k && k.latLngToContainerPoint([sp.lat, sp.lon]);
    if (k && k.getZoom() < 18 && HIER.punten.some(function (q, n) { return n !== i && k.latLngToContainerPoint([speldVan(q.stop).lat, speldVan(q.stop).lon]).distanceTo(hier) < 32; })) k.setView([sp.lat, sp.lon], Math.min(18, Math.round(k.getZoom()) + 2), { animate: false });
    HIER.stippen.forEach(function (s, n) { if (s.getElement()) s.getElement().classList.toggle('gekozen', n === i); });
    var uit = [el('h3', naamVan(p.stop))];
    if (naastEigen(p.stop)) uit.push(el('p', NAAST_ZIN, { class: 'klein naastZin' }));
    p.verhalen.forEach(function (x, n) {
      var t = inTaal(x);
      uit.push(eigenTekst(el('p', null, { class: 'tekst' }), t));
      if (t.taal !== TL.taal()) uit.push(el('p', ALLEEN_NL, { class: 'klein alleenNl' }));
      uit.push(bronP(x.bron));
      uit.push(el('button', 'Luister', { class: 'download', 'data-hierluister': String(n) }));
    });
    if (V.mag(voertuigNu, 'vannaar')) uit.push(el('button', 'Breng me hierheen', { class: 'download', 'data-knop': 'hierHeen' }));
    v.replaceChildren.apply(v, uit); v.hidden = false;
    v.scrollIntoView({ block: 'nearest' });
  }
  function hierLuister(n) { var p = HIER.stop, x = p && p.verhalen[Number(n)]; if (x) speel(K.sleutelBij(p.stop, x), inTaal(x).tekst); }
  function hierHeen() { var p = HIER.stop; if (!p) return; hierWeg(); KREEG = { naam: naamVan(p.stop), lat: speldVan(p.stop).lat, lon: speldVan(p.stop).lon }; $('#hier').hidden = true; kreegZet(); }
  function hierWeg() { stil(); if (HIER.kaart) { HIER.kaart.remove(); HIER.kaart = null; } HIER.stippen = []; }
  // 678/600: hulp in vier stappen, voor het voertuig dat je koos.
  function hulpOpen() {
    var bord = voertuigNu === 'trekker' || voertuigNu === 'scooter', boot = voertuigNu === 'boot';
    var l = voertuigNu === 'ov' ? ['Kies je halte en je lijn.', 'Kies waar je uitstapt.', 'Tik op Start. Onderweg hoor je elk verhaal.', 'Kijk zelf bij de halte hoe laat hij gaat.'] : bord ? ['Kies waar je heen gaat.', 'Kijk of je maten kloppen.', 'Tik op Start. Je hoort elke afslag.', 'Let zelf op de borden. Borden gaan altijd voor.']
      : [boot ? 'Kies een vaarroute, of tik op Vertel onderweg.' : 'Kies een route, of waar je heen wilt.', 'Tik op Start. Je plek blijft op je telefoon.', 'Ga op pad. Bij een plek met een verhaal begint het vanzelf.', 'Telefoon in je zak? Die knop staat achter Meer.'];
    $('#hulpStappen').replaceChildren.apply($('#hulpStappen'), l.map(function (z) { return el('li', z); }));
    naarScherm('#hulp');
  }
  function hierTerug() { hierWeg(); naarScherm('#start'); }
  function laagKnoppen() { Array.prototype.forEach.call(document.querySelectorAll('[data-laag]'), function (b) { b.setAttribute('aria-pressed', instel(b.getAttribute('data-laag')) === 'aan' ? 'true' : 'false'); }); }
  // 678/703: de app bewaart zichzelf bij de start van een rit, zodat herladen zonder bereik werkt. Stil: geen melding, geen geluid.
  function bewaarStil() {
    if (!('serviceWorker' in navigator)) return;
    try {
      navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; })
        .then(function (reg) { reg.active.postMessage({ soort: 'bewaar' }); }).catch(function () { /* deze browser bewaart niets */ });
    } catch (x) { /* idem */ }
  }
  // 678/801: WAT HAAL JE OP. wat = 'app' (startscherm: app, teksten en kaarten, zonder geluid), 'rit' (daarbij het geluid van DEZE route),
  // 'alles' (daarbij al het geluid) of 'paden' (alle wandelpaden, zonder geluid). Welk verhaal waar klinkt zegt hoorbaarLijst, en
  // of dat met de vaste stem is zegt stemVoor: dezelfde twee vragen als onderweg.
  function stemVoor(sleutel, tekst) { return (TEKSTTAAL[tekst] || 'nl') !== 'nl' ? { vast: null, tekst: tekst } : K.stemPlan(data && data.stem, sleutel, tekst); }
  function geluidVanRit(r) {
    var uit = [];
    if (RIT === r) r.stops.forEach(function (s) { hoorbaarLijst(s).forEach(function (v) { var p = stemVoor(sleutelVan(s, v), inTaal(v).tekst).vast; if (p && uit.indexOf(p) < 0) uit.push(p); }); });
    return uit;
  }
  function mbVan(lijst) { var b = K.stemBytes(data && data.stem, lijst); return b ? Math.max(1, Math.round(b / 1048576)) : 0; }
  function mbZet(knop, lijst) { var n = mbVan(lijst); knop.querySelector('small').textContent = n ? 'ongeveer ' + n + ' MB' : 'geen geluid nodig'; }
  var OPHAAL_RIT = null;
  // 678/812: al het geluid is Nederlands. Wie Duits of Engels koos, hoort de telefoonstem: daar heeft "Alles ophalen" geen nut.
  function allesToon() {
    var alles = $('#startAlles'); alles.hidden = !V.mag(voertuigNu, 'download') || TL.taal() !== 'nl'; $('#ritOphalen [data-knop="alles"]').hidden = TL.taal() !== 'nl';
    if (!alles.hidden) laad().then(function () { mbZet(alles, K.stemBestanden(data.stem)); }, function () {});
  }
  function ophaalToon() {
    var mag = !!RIT && !RIT.loopt && !RIT.trekker && V.mag(voertuigNu, 'download'), r = RIT;
    $('#ritOphalen').hidden = !mag; $('#ritDlZin').hidden = !mag;
    if (r !== OPHAAL_RIT) { OPHAAL_RIT = r; $('#ritDlZin').textContent = ''; }
    if (!mag) return;
    var eigen = $('[data-knop="ritDownload"]'); eigen.hidden = !!r.vrij;   // Vertel onderweg heeft geen route
    laad().then(function () {
      if (RIT !== r) return;
      if (!r.vrij) mbZet(eigen, geluidVanRit(r));
      mbZet($('#ritOphalen [data-knop="alles"]'), K.stemBestanden(data.stem));
    }, function () {});
  }
  function download(wat) {
    var opRit = !!RIT && !$('#rit').hidden, r = RIT, BEZIG = 'Bezig met bewaren...';
    var zeg = wat === 'paden' ? function (t) { $('#alleStand').textContent = t; } : opRit ? function (t) { $('#ritDlZin').textContent = t; } : meld;
    if (!('serviceWorker' in navigator)) { zeg('Deze browser kan niets bewaren voor onderweg.'); return; }
    zeg(wat === 'paden' ? 'Bezig met bewaren. Alle wandelpaden zijn ongeveer 2,5 MB.' : BEZIG);
    // op een route eerst wachten op de verhalen van de stille stukken: die horen er ook bij
    var geluid = wat === 'rit' ? Promise.resolve(r.stilKlaar).then(laad).then(function () { return geluidVanRit(r); })
      : wat === 'alles' ? laad().then(function () { return K.stemBestanden(data.stem); }) : Promise.resolve(null);
    Promise.all([geluid, navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; })]).then(function (x) {
      var lijst = x[0], reg = x[1];
      if (lijst && mbVan(lijst)) zeg('Bezig met bewaren. De vaste stem is ongeveer ' + mbVan(lijst) + ' MB.');
      navigator.serviceWorker.addEventListener('message', function op(e) {
        if (!e.data || e.data.soort !== 'download' || e.data.wat !== wat) return;
        navigator.serviceWorker.removeEventListener('message', op);
        zeg(wat === 'paden' && e.data.klaar ? 'Bewaard. Alle wandelpaden van Friesland staan op je telefoon.' : K.downloadZin(e.data));
      });
      downloadVakken(wat === 'paden').then(function (vakken) { reg.active.postMessage({ soort: 'download', wat: wat, vakken: vakken, geluid: lijst }); });
    }).catch(function () { zeg('Bewaren lukte niet in deze browser.'); });
  }
  // ---- Stap 4: de vaste opbouw van een plaats- en een routepagina. De kern (LRKern.pagina) maakt het model, hier staat alleen
  // het scherm. Altijd dezelfde vakken, in dezelfde volgorde: foto en tip (leeg = het vak is er niet), maker en maand, de
  // verhalen met hun bron en een luisterknop, praktisch, de bronnen. Er wordt niets aangevuld.
  var PAG = null;
  // Een vaste route van een ander voertuig: zeg welk, in plaats van een knop die er niet bij hoort.
  function routeWoord(code) {
    var v = V.VOERTUIGEN.filter(function (x) { return x.werkt && x.routesKnop && x.routes[0] === V.routeSoort(code); })[0];
    return v ? v.routesKnop.toLowerCase().replace(/s$/, '') : 'route voor een ander voertuig';
  }
  function toonPagina(soort, slug, blijf) {
    return laad().then(function (d) {
      var ding = (soort === 'r' ? d.routes : d.plaatsen).filter(function (x) { return x.slug === slug; })[0];
      if (!ding) { meld('Deze pagina is er niet.'); return; }
      var m = K.pagina(soort, ding, d.stops, (d.paginas || {})[soort + '/' + slug], d.maker, gemeld, d.stem);
      PAG = { soort: soort, slug: slug, model: m, klonk: !!(blijf && PAG && PAG.klonk), open: PAG && PAG.slug === slug && PAG.soort === soort ? PAG.open : -1 };
      var uit = [];
      if (m.foto) { var fig = el('figure', null, { class: 'foto' }); fig.appendChild(el('img', null, { src: m.foto.bestand, alt: m.foto.alt })); uit.push(fig); }
      if (m.tip) { var tip = el('div', null, { class: 'tip' }); tip.appendChild(el('h3', 'Tip van de maker')); tip.appendChild(el('p', m.tip, { 'data-eigen': '', lang: 'nl' })); uit.push(tip); }
      if (m.maker) uit.push(el('p', m.maker, { class: 'klein meta' }));
      if (soort === 'r') {
        uit.push(el('p', ding.km + ' km' + (ding.duur ? ' · ' + ding.duur : '') + (ding.via ? ' · via ' + ding.via : ''), { class: 'feit' }));
        if (ding.code === 'VEER') uit.push(el('button', 'Start de overtocht', { class: 'groot', 'data-knop': 'veerpont' }));
        if (ding.afspelen && V.routeBij(voertuigNu, ding.code)) uit.push(el('button', 'Start deze route', { class: 'groot', 'data-knop': 'loop', 'data-route': ding.code, 'data-van': 'pagina' }));
        else if (ding.afspelen) uit.push(el('p', 'Dit is een ' + routeWoord(ding.code) + '. Kies met Wissel een ander voertuig om hem te starten.', { class: 'klein', 'data-ander': '1' }));
      }
      if (soort === 'r') {   // 678/621: afdrukken. De lijst met plekken staat alleen op papier.
        uit.push(el('button', 'Afdrukken', { class: 'download', 'data-knop': 'afdrukken' }));
        var alleS = ding.stops.map(function (id) { return d.stops.filter(function (s) { return s.id === id; })[0]; }).filter(Boolean), nm = K.ritNamen(alleS), pl = el('div', null, { class: 'opPapier' }), ol = el('ol');
        alleS.forEach(function (s) { ol.appendChild(el('li', nm[s.id])); });
        pl.appendChild(el('h3', 'Plekken op volgorde')); pl.appendChild(ol); uit.push(pl);
      }
      if (soort === 'r' && ding.afspelen) { var paar = el('div', null, { class: 'paar' }); paar.appendChild(sterKnop(ding.code)); paar.appendChild(el('button', 'Deel', { class: 'download', 'data-deelroute': ding.slug })); uit.push(paar); }
      var gd = soort === 'r' && ding.lijn ? gedaanVak(ding.code, ding.lijn) : null;
      if (gd) { gd.appendChild(el('button', GEDAAN_WIS === ding.code ? 'Ja, wis het' : 'Wis wat je al deed', { class: 'fout', 'data-gedaanwis': ding.code })); uit.push(gd); }
      uit.push(el('h3', 'Verhalen'));
      uit.push(el('p', m.telling, { class: 'telling' }));
      m.verhalen.forEach(function (v, i) {
        var a = el('article', null, { class: 'verhaal', 'data-verhaal': K.verhaalSleutel(v.stop, v.nr) });
        a.appendChild(el('h4', v.naam));
        var vs = d.stops.filter(function (s) { return s.id === v.stop; })[0];
        if (vs && (soort === 'r' && ding.lijn ? naast(vs, K.lijnVan(ding.lijn), K.cumulatief(K.lijnVan(ding.lijn))) : naastEigen(vs))) a.appendChild(el('p', NAAST_ZIN, { class: 'klein naastZin' }));
        if (v.gemeld) {
          a.appendChild(el('p', 'Dit verhaal klinkt hier niet meer: jij meldde een fout.'));
          a.appendChild(zinVak(K.verhaalSleutel(v.stop, v.nr)));
          a.appendChild(el('button', 'Toch weer laten horen', { class: 'fout', 'data-knop': 'pagFoutTerug', 'data-i': String(i) }));
        } else {
          var x = inTaal(v);
          a.appendChild(eigenTekst(el('p', null, { class: 'tekst' }), x));
          if (x.taal !== TL.taal()) a.appendChild(el('p', ALLEEN_NL, { class: 'klein alleenNl' }));
          a.appendChild(bronP(v.bron));
          a.appendChild(el('button', 'Luister', { class: 'download', 'data-knop': 'pagLuister', 'data-i': String(i) }));
          a.appendChild(onthoudKnop(K.verhaalSleutel(v.stop, v.nr)));
          a.appendChild(el('button', 'Klopt dit niet?', { class: 'fout', 'data-knop': 'pagFout', 'data-i': String(i) }));
          if (PAG.open === i) {
            var k = el('div', null, { class: 'foutKeuze' });
            k.appendChild(el('p', 'Wat klopt er niet?'));
            [['feit', 'Een feit klopt niet'], ['plek', 'Verkeerde plek'], ['anders', 'Iets anders']].forEach(function (x) {
              k.appendChild(el('button', x[1], { class: 'fout', 'data-pagfout': x[0], 'data-i': String(i) }));
            });
            a.appendChild(k);
          }
        }
        uit.push(a);
      });
      if (m.zonder.length) {
        var det = el('details', null, { class: 'zonder' });
        det.appendChild(el('summary', 'Nog zonder verhaal (' + m.zonder.length + ')'));
        var ul = el('ul'); m.zonder.forEach(function (n) { ul.appendChild(el('li', n)); }); det.appendChild(ul);
        uit.push(det);
      }
      uit.push(el('h3', 'Praktisch'));
      var dl = el('dl', null, { class: 'praktisch' });
      m.praktisch.forEach(function (p) {
        dl.appendChild(el('dt', p.label));
        var dd = el('dd', p.tekst, { 'data-praktisch': p.sleutel });
        if (p.bekend) dd.appendChild(el('span', 'Bron: ' + p.bron, { class: 'klein bron' }));
        dl.appendChild(dd);
      });
      uit.push(dl);
      uit.push(el('h3', 'Bronnen'));
      if (m.bronnen.length) { var bl = el('ul', null, { class: 'bronnen' }); m.bronnen.forEach(function (b) { bl.appendChild(el('li', b)); }); uit.push(bl); }
      else uit.push(el('p', 'Nog geen bronnen: er staat hier nog geen verhaal met een bron.', { class: 'geenBron' }));
      if (m.stem) uit.push(el('p', m.stem, { class: 'klein stemRegel' }));
      var gids = el('p', null, { class: 'klein' });
      gids.appendChild(el('a', (soort === 'r' ? 'Deze route' : 'Deze plaats') + ' in de gewone gids', { href: GIDS + '/' + soort + '/' + slug, rel: 'nofollow' }));
      uit.push(gids);
      haak('pagina', { soort: soort, ding: ding, uit: uit });
      toonVel(m.kop, uit, RIT && RIT.loopt ? ritWeer : soort === 'r' ? routes : plaatsen, blijf);
      $('#vel').classList.toggle('afdruk', soort === 'r');
    }, function () { meld('De pagina is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function pagVerhaal(i) { return PAG && PAG.model.verhalen[Number(i)]; }
  function pagOpnieuw() { if (PAG) toonPagina(PAG.soort, PAG.slug, true); }
  function pagLuister(i) { var v = pagVerhaal(i); if (v && !v.gemeld) { PAG.klonk = true; speel(K.verhaalSleutel(v.stop, v.nr), inTaal(v).tekst); } }
  function pagFout(i) { if (!PAG) return; PAG.open = PAG.open === Number(i) ? -1 : Number(i); pagOpnieuw(); }
  function pagFoutMeld(i, keuze) {
    var v = pagVerhaal(i); if (!v) return;
    gemeld[K.verhaalSleutel(v.stop, v.nr)] = keuze; bewaarGemeld();
    stil();
    PAG.open = -1; pagOpnieuw();
  }
  function pagFoutTerug(i) {
    var v = pagVerhaal(i); if (!v) return;
    nietGemeld(K.verhaalSleutel(v.stop, v.nr)); bewaarGemeld(); pagOpnieuw();
  }

  // ---- Stap 3: een route afspelen. De kern rekent (LRKern.stap), hier staat alleen het scherm. Je plek wordt pas gevraagd
  // na een tik op Start. Een verhaal klinkt alleen als de poortwachter het goedkeurde (met bron); een stop zonder zo'n
  // verhaal toont alleen zijn naam -- liever stil dan een verhaal zonder bron. Afslagen zitten hier nog NIET in: die komen
  // uit de kern van de gewone gids (bouwplan punt 3, "niet opnieuw bedacht").
  var RIT = null;
  function naamVan(s) { return K.kortNaam(s); }   // de streep met spaties is een schermetiket; dit is ook wat de stem zegt
  // 678/822: bij een paar plekken ligt de goede plek (`speld`) niet waar het verhaal op de route klinkt. De speld op de kaart en wijzen waar het is: speldVan.
  // Geluid, rekenen, delen en GPX: lat en lon van de stop zelf.
  var NAAST_ZIN_M = 150, NAAST_ZIN = 'Deze plek ligt een stuk naast de route.';
  function speldVan(s) { return s.speld || s; }
  function naast(s, lijn, cum) { return !!(s.speld && lijn && lijn.length > 1 && K.opLijn(lijn, cum, s.speld).afstand > NAAST_ZIN_M); }
  // buiten een rit: tegen de route waar de stop bij hoort
  function naastEigen(s) {
    var r = s && s.speld && data.routes.filter(function (x) { return x.code === s.route; })[0];
    if (!r || !r.lijn) return false;
    var l = K.lijnVan(r.lijn); return naast(s, l, K.cumulatief(l));
  }
  // 678/565: een jaartal in een naam ("Observatiebunker Stavoren 1942") zegt de stem als jaar; de tabel komt uit de bouw.
  // 678/637: die tabel is Nederlands ("negentien vierenveertig"). In een andere taal krijgt de zin de naam met gewone cijfers; de stem van die taal leest ze zelf.
  function zegNaam(s) {
    var n = naamVan(s), t = data && data.stem && data.stem.namen, taal = TL.taal();
    return taal === 'nl' ? (t && t[n]) || n : n.replace(/\b(\d{1,2}) ([a-z]+ \d{4})\b/, function (heel, dag, maand) { var m = TL.zin(maand); return m === maand ? heel : dag + (taal === 'de' ? '. ' : ' ') + m; });   // "14 oktober 1944" -> "14 October 1944"
  }
  // Op het scherm: twee plekken met dezelfde naam in een rit krijgen hun etiket erbij (LRKern.ritNamen).
  function schermNaam(s) { return (RIT && RIT.namen && RIT.namen[s.id]) || naamVan(s); }
  function loop(code, vanPagina, om) {
    var geldt = wachtMerk();   // 678/641
    return laad().then(function (d) {
      if (!geldt()) return;
      var r = d.routes.filter(function (x) { return x.code === code; })[0];
      if (!r || !r.afspelen) { meld('Deze route kan hier nog niet worden afgespeeld.'); return; }
      if (!V.routeBij(voertuigNu, code)) return;   // een route start alleen bij het voertuig waar hij bij hoort
      var stops = r.stops.map(function (id) { return d.stops.filter(function (s) { return s.id === id; })[0]; }).filter(Boolean);
      om = !!om && !!r.om;   // 678/605: dezelfde route, de andere kant op
      var lijn = K.lijnVan(r.lijn); if (om) lijn = lijn.slice().reverse();
      var cum = K.cumulatief(lijn);
      stopRit();
      stil();
      RIT = { r: r, om: om, vanPagina: vanPagina, stops: stops, lijn: lijn, cum: cum, sm: K.stopMeters(lijn, cum, stops), voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: K.ritNamen(stops),
        terug: typeof vanPagina === 'function' ? vanPagina : vanPagina ? function () { toonPagina('r', r.slug); } : null };
      vasteAfslagen(om ? { code: r.code, afslagen: r.om.afslagen, gaten: r.om.gaten } : r);
      SCHERMEN.forEach(function (q) { $(q).hidden = q !== '#rit'; }); window.scrollTo(0, 0);
      $('#ritUitleg').hidden = true; $('#ritPlekken').hidden = true;
      kopZet(r.naam + (om ? ', andersom' : '')); $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false;
      var hoor = stops.reduce(function (n, q) { return n + hoorbaarLijst(q).length; }, 0);   // wat je deze keer echt hoort (hoogstens twee per plek, niet twee keer hetzelfde)
      $('#ritStand').textContent = r.km + ' km, ' + K.verhalenTekst(r.verhalen) + ' met een bron. ' + (hoor && hoor < r.verhalen ? 'Deze keer hoor je er ' + hoor + '. ' : '') + 'Tik op Start als je bij het begin bent.';
      tekenKaart();
      stilVul(d);   // 678/637: verhalen van onderweg voor de lange stille stukken
      return true;
    }, function () { meld('De route is nu niet te laden. Probeer het zo nog eens.'); });
  }
  // ---- 678/637: STILLE STUKKEN. Op een vaste route bleef het tot een uur stil, terwijl er verhalen van andere routes aan dezelfde weg liggen. Is een stuk
  // stiller dan de norm, dan klinken die verhalen ook. Welke dat zijn rekent stilstuk.js; de verhalen van de route zelf gaan altijd voor. Op het scherm heet
  // zo'n plek "Onderweg: ...". De lijst met plekken komt na de route: lukt dat niet, dan is het gewoon de route zelf.
  var ST = window.LRStil;
  function gaatMs() { return voertuigNu === 'boot' ? S.tempo(RIT.gemeten, O.BOOT_MS) : A.SNELHEID[rijdtAls()]; }   // op het water je echte vaart, zodra die gemeten is
  function stilVul(d) {
    var r = RIT; if (!ST.LANGS_M[voertuigNu] || window.__lrGeenExtra) return;
    r.stilKlaar = Promise.all([maatLaad(), streekLaad()]).then(function (l) {
      if (RIT !== r) return;
      // 678/673: nam je intussen een tussenstop, dan rekenen we op de getekende route (r.voorStop) en schuiven we wat achter de stop ligt mee op
      var b = r.voorStop || r;
      var van = function (s, vs) { return { id: s.id, lat: s.lat, lon: s.lon, verhalen: vs.map(function (v) { return { k: sleutelVan(s, v), tekst: v.tekst }; }) }; };
      var alle = plekkenLijst([d, l[0], l[1]]).filter(function (p) { return !p.plaats; }), mag = function (p, v) { return v.status === 'goedgekeurd' && magVerhaal(p, v); };
      var uit = ST.kies({ lijn: b.lijn, cum: b.cum, voertuig: voertuigNu, ms: gaatMs(), zelfde: d.zelfde,
        eigen: b.stops.map(function (s, i) { return Object.assign(van(s, hoorbaarLijst(s)), { meter: b.sm[i].meter }); }),
        alleen: b.stops.reduce(function (u, s) { return u.concat(s.verhalen.map(function (v) { return sleutelVan(s, v); })); }, []),
        kandidaten: alle.map(function (p) { return van(p, p.verhalen.filter(function (v) { return mag(p, v); })); }) });
      // wie al onderweg is (Ga verder) krijgt alleen wat nog voor hem ligt
      var opNu = function (m) { return b !== r && m > b.m ? m + (r.cum[r.cum.length - 1] - b.cum[b.cum.length - 1]) : m; };
      uit = uit.filter(function (x) { return opNu(x.meter) > r.voortgang; });
      if (!uit.length) return;
      uit.forEach(function (x) {
        var p = alle.filter(function (q) { return q.id === x.id; })[0];
        var s = Object.assign({}, p, { id: 'langs-' + p.id, vanStop: p.id, extra: true, verhalen: p.verhalen.filter(function (v) { return x.verhalen.indexOf(sleutelVan(p, v)) >= 0; }).map(function (v) { return Object.assign({}, v, { stop: v.stop || p.id }); }) });
        r.stops.push(s); r.sm.push({ id: s.id, meter: opNu(x.meter), naastLijn: x.naastLijn }); stopPunt(s);
        if (b !== r) { b.stops.push(s); b.sm.push({ id: s.id, meter: x.meter, naastLijn: x.naastLijn }); }
      });
      var n = uit.reduce(function (t, x) { return t + x.verhalen.length; }, 0);
      ophaalToon();
      if (!r.loopt) { $('#ritUitleg').textContent = n === 1 ? 'Onderweg hoor je ook 1 verhaal van een andere plek aan je weg.' : 'Onderweg hoor je ook ' + n + ' verhalen van andere plekken aan je weg.'; $('#ritUitleg').hidden = false; }
    }, function () { /* dan alleen de verhalen van de route zelf */ });
  }
  function eigenStops() { return RIT.stops.filter(function (s) { return !s.extra; }); }
  // De volgende plek van de route zelf, voor "Volgende stop".
  function eigenVolgende(u) {
    var v = u.volgende; if (!v || !RIT.stops.some(function (s) { return s.extra && s.id === v.id; })) return v;
    v = null; RIT.sm.forEach(function (x) { if (!RIT.gehad[x.id] && x.meter > u.voortgang && (!v || x.meter < v.m) && eigenStops().some(function (s) { return s.id === x.id; })) v = { id: x.id, m: x.meter }; });
    return v && { id: v.id, meter: v.m - u.voortgang };
  }
  // Mag dit verhaal van onderweg nog beginnen? Niet als er zo een verhaal van de route zelf komt, en niet als je er al ruim voorbij bent.
  function extraMag(s, v) {
    if (!s.extra) return true;
    var tot = Infinity, ms = Math.max(gaatMs(), RIT.snelheid || 0);
    verhaalStops().forEach(function (x) { var m = x.meter - RIT.voortgang; if (m >= 0 && eigenStops().some(function (q) { return q.id === x.id; })) tot = Math.min(tot, m); });
    return !!v && ST.past(v.tekst, tempoNu(), tot, ms) && !plekVoorbij(s);
  }
  function plekVoorbij(s) {   // langs de lijn gerekend; zonder route (Vertel onderweg) weten we het niet
    var x = RIT.vrij ? null : RIT.sm.filter(function (q) { return q.id === s.id; })[0];
    return !!x && ST.voorbij(RIT.voortgang - x.meter, Math.max(gaatMs(), RIT.snelheid || 0));
  }
  // Komt er binnen een paar tellen een afslag, dan begint er geen verhaal: anders hoor je een woord en dan de afslag. Hoogstens veertig tellen.
  function verhaalMag() {
    if (!RIT.afslagen || !(RUST_S > 0) || !magKlinken('afslag') || !magKlinken('verhaal')) return true;
    var nu = Date.now(), rust = A.rustS(RIT.afslagen, RIT.voortgang, RIT.vervoer, RIT.hier && RIT.hier.snelheid, RIT.gezegdAf);
    if (ST.beginNu(rust, RIT.rustT ? (nu - RIT.rustT) / 1000 : 0)) { RIT.rustT = 0; return true; }
    RIT.rustT = RIT.rustT || nu; return false;
  }
  function stopPunt(s) {   // een plek op de kaart: een rondje; een verhaal van onderweg een kleiner rondje, helemaal gevuld
    if (!RIT.kaart || !window.L || s.eigen || RIT.vrij) return;
    window.L.circleMarker([speldVan(s).lat, speldVan(s).lon], s.extra ? { radius: 6, color: '#0B3D5C', weight: 2, fillColor: '#0B3D5C', fillOpacity: 1 } : { radius: 9, color: '#0B3D5C', weight: 3, fillColor: '#fff', fillOpacity: 1 }).bindTooltip(schermNaam(s)).addTo(RIT.kaart);
  }
  function andersom() { if (RIT && RIT.r && RIT.r.om && !RIT.loopt && !RIT.bew) loop(RIT.r.code, RIT.vanPagina, !RIT.om); }
  // ---- 678/596: VERTEL ONDERWEG. Geen route: je gaat gewoon op pad, en komt er een plek met een verhaal, dan hoor je het. Er is dus geen lijn, geen
  // afslag en geen eind; de rest (kaart, geluid, Meer, telefoon in je zak) is dezelfde rit. Je plek blijft op de telefoon.
  function vrij() {
    var geldt = wachtMerk();
    return Promise.all([laad(), maatLaad(), streekLaad()]).then(function (d) {
      if (!geldt()) return;
      var stops = plekkenLijst(d).filter(function (s) { return !s.plaats && hoorbaar(s); });
      if (!stops.length) { meld('Er staat nu geen enkel onderwerp aan. Kijk bij Instellingen.'); return; }
      stopRit(); stil();
      RIT = { vrij: true, r: null, vervoer: V.voertuig(voertuigNu).vervoer || 'varen', stops: stops, lijn: [], cum: [0], sm: [], voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: K.ritNamen(stops), terug: function () { naarScherm('#start'); verderToon(); } };
      naarScherm('#rit'); window.scrollTo(0, 0);
      kopZet('Vertel onderweg'); $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false; $('#ritPlekken').hidden = true;
      $('#ritStand').textContent = 'Tik op Start en ga op pad. Kom je langs een plek met een verhaal, dan hoor je het.';
      $('#ritUitleg').textContent = 'De gids kent nu ' + stops.length + ' plekken met een verhaal, de meeste bij Stavoren.'; $('#ritUitleg').hidden = false;
      tekenKaart();
      return true;
    }, function () { meld('De plekken zijn nu niet te laden. Probeer het zo nog eens.'); });
  }
  function vrijPlek(plek) {
    var los = [], u = O.vrijKijk(RIT.stops, plek, RIT.gehad, voertuigNu, K.afstandM);
    // wacht er nog een verhaal van een plek die al ver achter je ligt, dan laten we het los; kom je er weer, dan mag het alsnog
    RIT.wacht = (RIT.wacht || []).filter(function (w) { var houd = w.s === RIT.stop || K.afstandM(plek, w.s) <= O.VRIJ_KWIJT_M; if (!houd) los.push(w.s.id); return houd; });
    los.forEach(function (id) { delete RIT.gehad[id]; }); if (los.length) toonWacht();
    u.hier.forEach(function (id) { RIT.gehad[id] = 'bereikt'; });
    if (u.hier.length) { maatBereikt(u.hier); RIT.stopPlek = { lat: plek.lat, lon: plek.lon }; }
    var s = u.dichtst && RIT.stops.filter(function (x) { return x.id === u.dichtst.id; })[0];
    var waar = s ? schermNaam(s) + ', ' + K.afstandTekst(s.speld ? K.afstandM(plek, s.speld) : u.dichtst.meter) + ', naar ' + A.windrichting(A.peiling(plek, speldVan(s))) + '.' : '';
    vrijPunten(plek);
    // 678/634: is er binnen drie kilometer niets, dan zegt de gids dat een keer. Staat er al een zin te wachten, dan komt hij later.
    if (!RIT.geenGezegd && RIT.loopt && !RUSTIG && s && !u.hier.length && !(plek.nauwkeurig > 100) && u.dichtst.meter > O.VOOR_M && magKlinken('verhaal')) { RIT.geenGezegd = true; zegRustig(GEEN_ZIN); }
    $('#ritStand').textContent = !s ? 'Je hebt alle verhalen gehoord die ik ken.' : u.dichtst.meter > O.VRIJ_VER_M ? 'Hier in de buurt ken ik nog geen verhaal. Het dichtstbij is ' + waar : 'Dichtstbij: ' + waar;
    if (!$('#ritStop').hidden && !$('#ritStop').classList.contains('open') && RIT.stopPlek && K.afstandM(plek, RIT.stopPlek) > PLEK_WEG_M && !bezigMetVerhaal() && !RIT.wacht.length && !meldtNu() && window.innerWidth < 1000) $('#ritStop').hidden = true;
  }
  // 678/634: zonder route staan er hoogstens vier plekken met een verhaal op de kaart, voor je en binnen drie kilometer. Een tik zegt de naam.
  var GEEN_ZIN = 'Hier in de buurt ken ik nog geen verhaal.';
  function vrijPuntenWeg() { if (RIT && RIT.punten) { RIT.punten.remove(); RIT.punten = null; RIT.puntenSleutel = ''; } }
  function vrijPunten(plek) {
    if (!RIT.kaart || !window.L) return;
    var l = O.vooruit(RIT.stops, plek, rijKoers(), RIT.gehad, K.afstandM), sleutel = l.map(function (x) { return x.id; }).join(' ');
    if (RIT.punten && RIT.puntenSleutel === sleutel) return;
    vrijPuntenWeg();
    var L = window.L, groep = L.layerGroup().addTo(RIT.kaart);
    l.forEach(function (x) {
      var naam = schermNaam(x.p);
      var m = L.marker([speldVan(x.p).lat, speldVan(x.p).lon], { icon: L.divIcon({ className: 'verhaalPunt', html: LA.BALLON, iconSize: [72, 86], iconAnchor: [36, 43] }), title: naam, alt: naam, keyboard: true }).addTo(groep);
      m.on('click', function () { kaartNaam($('#kaart'), naam, 'Een plek met een verhaal'); });
    });
    RIT.punten = groep; RIT.puntenSleutel = sleutel;
  }
  // 678/591: rijd je harder, dan zie je verder; vlak voor een afslag komt de kaart dichterbij. De rekenregels zijn die van de gewone gids
  // (rijzoom.js). Alleen op een fiets, in de auto, op de trekker en op de scooter; wie zelf zoomt houdt dat even.
  var ZOOMT = { fiets: 'fietsen', auto: 'auto', trekker: 'trekker', scooter: 'scooter' };
  function rijZoom(plek, nu, u) {
    var soort = ZOOMT[voertuigNu], RZ = window.RijZoom; if (!soort || !RZ || !RIT.loopt || instel('zoomt') !== 'aan') return;
    var v = typeof plek.snelheid === 'number' ? plek.snelheid : null;
    if (v === null && RIT.zoomVan && nu > RIT.zoomVan.t) v = K.afstandM(RIT.zoomVan, plek) / ((nu - RIT.zoomVan.t) / 1000);   // niet elke telefoon meldt een snelheid
    RIT.zoomVan = { lat: plek.lat, lon: plek.lon, t: nu };
    if (!RIT.volger) { RIT.volger = RZ.maakVolger(); RIT.volger.volgende(RIT.kaart.getZoom()); }
    var gem = RIT.volger.meting(v), l = RIT.afslagen || (RIT.trekker && RIT.trekker.afslagen) || [], af = null; if (gem === null) return;
    l.forEach(function (a) { var m = a.opMeter - u.voortgang; if (m > 0 && a.soort !== 'kijk' && (af === null || m < af)) af = m; });
    var h = $('#kaart').clientHeight, z = RIT.volger.volgende(RZ.doelZoom({ voertuig: soort, v: gem, lat: plek.lat, pxVooruit: h * (RIT.gedraaid ? O.JIJ_OP : 0.5), afslagM: u.vanRoute ? null : af, schuif: O.schuif(instel('dichtbij')) }), RIT.kaart.getZoom());
    if (z === null || z === RIT.kaart.getZoom()) return;
    RIT.zelfZoom = true; RIT.kaart.setZoom(z, { animate: false }); RIT.zelfZoom = false;
  }
  function gedaanToon(u) {
    var tot = RIT.cum[RIT.cum.length - 1] || 1, m = u.voortgang;
    $('#ritBalkje').hidden = !RIT.loopt || !!RIT.vrij; $('#ritBalkje i').style.width = Math.min(100, Math.round(m / tot * 100)) + '%';
    if (!RIT.gedaan || Math.abs(m - RIT.gedaanM) < 15) return;
    RIT.gedaanM = m; var p = []; for (var i = 0; i < RIT.lijn.length && RIT.cum[i] <= m; i++) p.push([RIT.lijn[i].lat, RIT.lijn[i].lon]);
    RIT.gedaan.setLatLngs(p);
  }
  // 678/621: je spoor. Alleen in het geheugen van deze rit: het gaat met RIT weg, wordt niet bewaard en niet gedeeld.
  var SPOOR_STAP_M = 8, SPOOR_MAX = 20000;
  function spoorTel(plek) {
    if (!RIT.loopt || plek.nauwkeurig > 50) return;
    var l = RIT.spoor = RIT.spoor || [], v = l[l.length - 1];
    if (v && K.afstandM({ lat: v[0], lon: v[1] }, plek) < SPOOR_STAP_M) return;
    if (l.length < SPOOR_MAX) l.push([plek.lat, plek.lon]);
    spoorToon();
  }
  function spoorToon() {
    if (!RIT || !RIT.kaart || !window.L) return;
    var wil = instel('spoor') === 'aan' && RIT.spoor && RIT.spoor.length > 1;
    if (!wil) { if (RIT.spoorLijn) { RIT.spoorLijn.remove(); RIT.spoorLijn = null; } return; }
    if (RIT.spoorLijn) RIT.spoorLijn.setLatLngs(RIT.spoor);
    else RIT.spoorLijn = window.L.polyline(RIT.spoor, { className: 'spoorLijn', interactive: false }).addTo(RIT.kaart);
  }
  // 678/624: laadt de kaart niet (geen bereik, of het kaartprogramma zelf kwam niet), dan staat dat er. Een grijs vlak zonder uitleg lijkt een kapotte gids,
  // en de gids doet het gewoon. Zodra er een stuk kaart binnenkomt gaat de zin weer weg.
  var KAART_ZIN = { praat: 'De kaart laadt niet. De gids praat gewoon door.', stil: 'De kaart laadt niet. De rit gaat gewoon door.', kies: 'De kaart laadt niet. Probeer het zo nog eens, met bereik.' };
  function kaartMeld(vak, mis) {
    var p = vak.querySelector('.kaartMis');
    if (!mis) { if (p) p.hidden = true; return; }
    if (!p) { p = el('p', null, { class: 'kaartMis', role: 'status' }); vak.appendChild(p); }
    var z = vak.id !== 'kaart' ? KAART_ZIN.kies : magKlinken('verhaal') || magKlinken('afslag') ? KAART_ZIN.praat : KAART_ZIN.stil;
    if (p.hidden || p.getAttribute('data-zin') !== z) { p.textContent = z; p.setAttribute('data-zin', z); p.hidden = false; }
  }
  // De ondergrond van elke kaart in deze app: een plek, dus elke kaart zegt het als hij niet laadt.
  function kaartGrond(k, bron) {
    var t = window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: bron || '' }), st = { lukt: 0, mis: 0 }, klok = null, binnen = k.getContainer(), vak = binnen.id === 'kaartBinnen' ? $('#kaart') : binnen;
    function kijk(ms) { kaartMeld(vak, LW.kaartMis({ lukt: st.lukt, mis: st.mis, bezigMs: ms })); }
    t.on('loading', function () { st = { lukt: 0, mis: 0 }; clearTimeout(klok); klok = setTimeout(function () { kijk(LW.KAART_WACHT_MS); }, window.__lrKaartWachtMs || LW.KAART_WACHT_MS); });
    t.on('tileload', function () { if (!st.lukt++) { clearTimeout(klok); kaartMeld(vak, false); } });
    t.on('tileerror', function () { st.mis++; });
    t.on('load', function () { clearTimeout(klok); kijk(0); });
    k.on('unload', function () { clearTimeout(klok); kaartMeld(vak, false); });
    t.addTo(k);
    // 678/690: Chrome maakt van een lijn met een naamkaartje een Tab-stop. Daar valt niets te doen: Tab slaat hem over.
    var geenTab = function (l) { var e = l.getElement && l.getElement(); if (e && e.tagName === 'path') e.setAttribute('tabindex', '-1'); };
    k.on('layeradd', function (ev) { geenTab(ev.layer); }); k.eachLayer(geenTab);
    return t;
  }
  // 678/634: ontbreekt het kaartonderdeel zelf, dan doen de knoppen van de kaart niets: weg ermee, en elke plek waar een kaart hoorde zegt het.
  function geenKaart(vak) {
    if (window.L) return;
    $('#kaartKnoppen').hidden = true; $('#kaartBron').hidden = true;
    if (!vak) return;
    vak.hidden = false; vak.classList.add('geenKaart'); kaartMeld(vak, true);
  }
  function kopZet(t) { RIT.naam = t; $('#ritKop').textContent = t; }   // de naam lezen we nooit van het scherm terug: daar kan hij vertaald staan
  function tekenKaart() {
    ophaalToon();
    voorafToon();
    geenKaart();
    if (RIT && !window.L) kaartMeld($('#kaart'), true);
    if (!window.L || !RIT) return;   // zonder Leaflet werkt de rit ook, alleen zonder kaart
    // zoomSnap: de route vult het beeld (met hele zoomstappen blijft er op een breed scherm tot de helft leeg)
    // 678/564: de kaart zit in #kaartBinnen; de knoppen (+, -, kompas, Volg mij) en de bronregel staan er los overheen, zodat
    // ze niet meedraaien. Eerst het vak terug naar gewoon (na een nieuwe route kan het nog gedraaid staan).
    kaartRecht();
    var L = window.L, k = L.map('kaartBinnen', { zoomControl: false, attributionControl: false, zoomSnap: 0.25 });
    kaartGrond(k);
    laagOp(k);
    k.on('dragstart', function () { if (RIT && RIT.loopt) { RIT.volg = false; kaartKnoppen(); } });
    var punten = RIT.lijn.map(function (p) { return [p.lat, p.lon]; });
    // Op maat: per stuk een lijn, en een stippellijn waar de planner geen weg vond.
    (RIT.maat ? RIT.maat.stukken : RIT.ov ? RIT.ov.reis.stukken : [{ weg: true, lijn: RIT.lijn }]).forEach(function (s) {
      if (s.lijn.length < 2) return;   // je staat er al
      var p = s.lijn.map(function (q) { return [q.lat, q.lon]; });
      if (s.weg) L.polyline(p, { color: '#EEFF00', weight: 7, opacity: 1 }).addTo(k);
      L.polyline(p, { color: s.weg ? '#0B3D5C' : 'var(--blauw)', weight: s.weg ? 2 : 4, opacity: 1, dashArray: s.weg ? null : '2 10' }).addTo(k);
    });
    // 678/625: fietspad en brommerpad (alleen de scooter komt daar) in een eigen kleur EN een onderbroken lijn
    ((RIT.trekker && RIT.trekker.paden) || []).forEach(function (l) {
      var p = l.map(function (q) { return [q.lat, q.lon]; });
      L.polyline(p, { color: '#fff', weight: 7, opacity: 1, interactive: false }).addTo(k);
      L.polyline(p, { color: 'var(--pad)', weight: 5, opacity: 1, dashArray: '10 8', lineCap: 'butt', interactive: false, className: 'padLijn' }).addTo(k);
    });
    RIT.kaart = k; RIT.stops.forEach(stopPunt);   // een eigen punt is een ruit met een nummer (hieronder), geen rondje; zonder route: zie vrijPunten
    if (RIT.ov) RIT.ov.reis.haltes.forEach(function (h, i, l) {   // haltes klein; waar je uitstapt een ruit met een U
      if (i < l.length - 1) L.circleMarker([h.lat, h.lon], { radius: 4, color: '#0B3D5C', weight: 2, fillColor: '#0B3D5C', fillOpacity: 1 }).bindTooltip(h.naam).addTo(k);
      else L.marker([h.lat, h.lon], { icon: L.divIcon({ className: 'viaPunt', html: '<span><b>U</b></span>', iconSize: [30, 30], iconAnchor: [15, 15] }), keyboard: false }).bindTooltip(h.naam).addTo(k);
    });
    if (RIT.tussen) L.marker([RIT.tussen.lat, RIT.tussen.lon], { icon: L.divIcon({ className: 'viaPunt', html: '<span><b>T</b></span>', iconSize: [30, 30], iconAnchor: [15, 15] }), keyboard: false }).bindTooltip('Tussenstop').addTo(k);
    (RIT.via || []).forEach(function (q, i) {   // een punt dat je zelf koos: een ruit met een nummer, geen rondje (dat is een plek met een naam)
      L.marker([q.lat, q.lon], { icon: L.divIcon({ className: 'viaPunt', html: '<span><b>' + (i + 1) + '</b></span>', iconSize: [30, 30], iconAnchor: [15, 15] }), keyboard: false }).addTo(k);
    });
    k.invalidateSize(false);
    // 678/637: niet achter de knoppen links en de regel onderaan. Boven alleen extra ruimte als het bordje Begin anders buiten beeld valt:
    // met een vaste rand van 48 en 44 vulde de route op een telefoon nog maar de helft van de kaart.
    var vak = L.latLngBounds(punten.concat(RIT.stops.map(function (s) { return [speldVan(s).lat, speldVan(s).lon]; }))), pas = function (boven) { k.fitBounds(vak, { paddingTopLeft: [76, boven], paddingBottomRight: [24, 24], maxZoom: 17, animate: false }); };
    pas(24);
    if (punten.length && k.latLngToContainerPoint(punten[0]).y < 46) pas(48);
    beginPunt();
    // 678/591: het stuk dat je al had, in grijs, over de gele lijn heen
    RIT.gedaan = L.polyline([], { color: '#8A9BA8', weight: 7, opacity: 1, interactive: false }).addTo(k); RIT.gedaanM = 0;
    k.on('zoomstart', function () { if (RIT && RIT.volger && !RIT.zelfZoom) RIT.handZoom = true; });
    k.on('zoomend', function () { if (RIT && RIT.volger && RIT.handZoom) { RIT.handZoom = false; RIT.volger.handmatig(k.getZoom()); } });
    RIT.kaart = k; RIT.ikPijl = null; RIT.volger = null;
    RIT.spoorLijn = null; spoorToon();
    kaartKnoppen();
  }
  // 678/637: waar je begint: een driehoek met het woord erbij, tot je op Start tikt
  function beginPunt() {
    var p = RIT.lijn[0]; if (RIT.begin) { RIT.begin.remove(); RIT.begin = null; } if (!p || RIT.loopt || !RIT.kaart || !window.L) return;
    RIT.begin = window.L.marker([p.lat, p.lon], { icon: window.L.divIcon({ className: 'beginPunt', html: '<b>Begin</b><i></i>', iconSize: [96, 44], iconAnchor: [48, 44] }), keyboard: false, interactive: false, zIndexOffset: 1000 }).addTo(RIT.kaart);
  }
  function stopRit() {
    if (RIT) ritAf();   // eerst bewaren: hieronder gaat de rit weg
    $('#ritAan').hidden = true; $('#ritLangs').hidden = true; $('#ritVer').hidden = true; $('#ritBalkje').hidden = true; $('#ritBalkje i').style.width = '0%';
    $('#ritAfslag').hidden = true; $('#ritAfslag').removeAttribute('data-soort'); afBalkWeg();
    onderwegStop();
    $('#ritBoot').hidden = true; vrijPuntenWeg(); kaartNaamWeg();
    if (TUSSEN.kaart) { TUSSEN.kaart.remove(); TUSSEN.kaart = null; }
    andersWeg();
    if (!RIT) return;
    if (RIT.wachtKlok) clearInterval(RIT.wachtKlok);
    if (RIT.kijk != null && navigator.geolocation) navigator.geolocation.clearWatch(RIT.kijk);
    if (RIT.kaart) RIT.kaart.remove();
    helemaalStil(); $('#maxVak').hidden = true; $('#ritBron').hidden = true;   // 678/641: gestopt is stil, ook midden in de startzin of een afslag
    RIT = null;
  }
  function ritStart() {
    if (!RIT) return;
    if (!navigator.geolocation) { $('#ritStand').textContent = 'Deze telefoon kan zijn plek niet doorgeven.'; return; }
    if (RIT.trekker) { vorigeBewaar(); trNuBewaar(Date.now()); zeg(TR.PROEF_ZIN, 'proef'); }   // de eerste zin van elke trekkerrit
    var stond = ['#ritOphalen', '#ritDlZin', '#ritVooraf', '#ritLangs', '#ritStijl', '#ritVer', '[data-knop="anders"]'].map(function (q) { return [q, $(q).hidden]; });
    $('#ritStand').textContent = 'Even kijken waar je bent...';
    if (RIT.begin) { RIT.begin.remove(); RIT.begin = null; }
    $('#ritBewaar').hidden = true;
    $('[data-knop="ritStart"]').hidden = true;   // eenmaal gestart is de knop klaar; de kaart krijgt de ruimte
    uitlegWeg();
    piepKlaar();   // het geluid mag alleen na een tik beginnen: dit is die tik
    $('#ritVer').hidden = true;
    onderwegStart();   // ook het scherm aanhouden mag alleen na een tik
    // 678/741: het net voor de weg terug nu vast halen, zolang er bereik is. Niet bij "vooraf klaarzetten uit" of databesparing: dan pas als je eraf bent
    if (zelfTerug() && !RIT.wijzer && (voorafKeuze() === 'aan' || (voorafKeuze() !== 'uit' && !VL.spaart(omgeving())))) terugNet();
    bewaarStil();
    if (RIT.waarschuwing && magKlinken('afslag')) { zegAfslag(RIT.waarschuwing); RIT.waarschuwTot = STEM.afslagTot; }   // 678/610: over een drukke weg: nog een keer, voor de eerste afslag
    startZeg();
    RIT.kijk = navigator.geolocation.watchPosition(function (pos) {
      ritPlek({ lat: pos.coords.latitude, lon: pos.coords.longitude, nauwkeurig: pos.coords.accuracy, snelheid: pos.coords.speed });
    }, function (fout) {
      if (!RIT || !RIT.loopt) return;
      if (RIT.hier || !TOE.geweigerd('plek', fout)) { $('#ritStand').textContent = 'Je telefoon vindt je plek nu niet. Ik blijf zoeken.'; plekWeg(); return; }
      // je zei nee: de rit begint niet. Terug naar het overzicht, met de startknop en hoe je het aanzet.
      if (RIT.kijk != null) navigator.geolocation.clearWatch(RIT.kijk);
      RIT.kijk = null; stil(); onderwegStop(); stond.forEach(function (x) { $(x[0]).hidden = x[1]; });
      $('#ritStand').textContent = 'Zonder je plek kan de route niet meelopen.'; $('[data-knop="ritStart"]').hidden = false; uitlegAan($('#ritStand'), 'plek'); window.scrollTo(0, 0);
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
  }
  // 678/634: de startzin. Kort, een keer, achter wat er al in de rij staat (de proefzin van de trekker, een waarschuwing over een drukke weg).
  // Hij wordt uitgepraat zoals een afslag: een verhaal dat meteen komt sluit er achteraan. Een echte afslag gaat wel voor.
  function startZeg() {
    if (RIT.startGezegd || !magKlinken('verhaal')) return;
    RIT.startGezegd = true;
    var z = O.startZin(RIT.vrij ? '' : RIT.naam), tot = Math.max(Date.now(), RIT.waarschuwTot || 0, STEM.afslagTot) + Math.max(2000, z.length * 90 / tempoNu());
    telefoonStem(z); STEM.bron = 'afslag'; STEM.afslagTot = tot; STEM.zegT = Date.now();
    if (RIT.waarschuwTot) RIT.waarschuwTot = tot;
  }
  // 678/623: NOG NIET OP DE ROUTE. Wie begint terwijl hij nog niet bij de lijn is, is niet "van de route af": hij moet er nog heen. Hoe ver, welke kant
  // op, en een keer hardop. Daarna brengt de weg terug (terugAf) je erheen; alleen de trekker en de scooter rekenen hun rit opnieuw uit (trekkerAf).
  // Alleen op het water nog een stippellijn (678/767). Op het water zeggen we erbij dat je zelf kijkt waar je kunt varen: de richting is geen vaarweg.
  function naarRoute(u, plek) {
    if (!u.vanRoute || RIT.opLijn) { if (!u.vanRoute) terugStreep(null); return null; }
    var t = A.terug(RIT.lijn, RIT.cum, plek, 0), v = voertuigNu, tel = TR.afTel(RIT.naarTel, true, plek.nauwkeurig, Date.now());
    if (opWater() && (RIT.terugMis || (RIT.af && RIT.af.mis))) terugStreep(plek, t.punt); else terugStreep(null);   // 678/767: op land nooit stippels
    RIT.naarTel = tel.stand;
    return { zeg: tel.opnieuw, tekst: (v === 'lopen' ? 'Loop' : v === 'boot' ? 'Vaar' : 'Rijd') + ' naar de route. ' + t.zin + (v === 'boot' ? ' Kijk zelf waar je kunt varen.' : '') };
  }
  function naarZeg(naar) { if (!naar || !naar.zeg || RIT.naarGezegd || (zelfTerug() && !opWater())) return; RIT.naarGezegd = true; zegAfslag(naar.tekst); }
  function terugStreep(plek, punt) {   // van jou naar de lijn; null = weg ermee
    if (RIT.terugLijn && (!plek || RIT.terugKaart !== RIT.kaart)) { RIT.terugLijn.remove(); RIT.terugLijn = null; }
    if (!plek || !RIT.kaart || !window.L) return;
    var p = [[plek.lat, plek.lon], [punt.lat, punt.lon]];
    if (RIT.terugLijn) RIT.terugLijn.setLatLngs(p);
    else { RIT.terugLijn = window.L.polyline(p, { color: '#B00020', weight: 5, opacity: 1, dashArray: '4 12' }).addTo(RIT.kaart); RIT.terugKaart = RIT.kaart; }
  }
  function rijdtAls() { return RIT.trekker ? 'auto' : RIT.vervoer || ({ F: 'fietsen', A: 'auto', B: 'fietsen', V: 'auto' })[String((RIT.r && RIT.r.code) || '').charAt(0)] || 'wandelen'; }
  function ritPlek(plek) {
    if (!RIT) return;
    // waar je nu bent en hoe hard je gaat: daar begint een tussenstop, en boven wandeltempo gaat het typen op slot (678/569)
    var hadHier = !!RIT.hier;
    // 678/703: een grove plek gaat nooit over een goede heen
    if (RIT.ov || !K.grof(plek)) RIT.hier = { lat: plek.lat, lon: plek.lon, snelheid: typeof plek.snelheid === 'number' ? plek.snelheid : RIT.hier ? RIT.hier.snelheid : null };
    if (!$('#tussen').hidden) { tussenSlot(); if (!hadHier) tussenStand(); }
    if (RIT.loopt && !$('#vel').hidden && RIT.hier && RIT.hier.snelheid > PAG_WEG_MS) terug();   // je rijdt weer: terug naar de kaart
    andersTik();
    if (!$('#ritStop').hidden) paginaKnop();
    RIT.camSpoor = CA.volg(RIT.camSpoor, plek, Date.now());   // sta je stil of rijd je? (camera-ogen)
    if (RIT.loopt && !(plek.nauwkeurig > 1000) && Date.now() - plekOnthouden >= PLEK_ELKE_MS) { plekOnthouden = Date.now(); onthoudPlek(plek.lat, plek.lon); }
    spoorTel(plek);
    if (!RIT.ov && K.grof(plek)) { plekGrof(); return; }   // de bus en de trein wegen zelf al hoe goed de plek is
    plekScherp();
    var vNu_ = snelheidNu(plek, Date.now()); RIT.vLaatst = vNu_;
    if (vNu_ > TYP_STIL_MS && !$('#puntVak').hidden) puntVeld(false);
    if (RIT.ov) { ovPlek(plek); return; }
    // 678/573: hoe ver je sinds de vorige goede plek gekomen kunt zijn. De allereerste plek mag overal op de lijn liggen.
    var nuT = Date.now(), verM = RIT.goedT ? K.verVan((nuT - RIT.goedT) / 1000, plek.snelheid, A.SNELHEID[rijdtAls()], plek.nauwkeurig) * (window.__lrVer || 1) : 0;
    var voor = K.voorM({ lopen: 'wandelen', fiets: 'fietsen', auto: 'auto' }[voertuigNu], vNu_);   // 678/621
    if (RIT.terugweg) verM = Math.max(verM, RIT.terugweg.aanM - RIT.voortgang + 200);   // 678/767: tot waar ik je heen breng mag je zo op de lijn staan
    koersTel(plek); tegenTel(plek);
    var stapNu = function () { return RIT.vrij ? { voortgang: 0, vanRoute: false, voorbij: [], bereikt: [] } : K.stap(RIT.lijn, RIT.cum, RIT.sm, RIT.stops, plek, vanafM(plek), RIT.gehad, RIT.maat || RIT.voorStop ? 15 : 0, verM, RIT.sprong, voor, !!RIT.maat && !RIT.wijzer && !RIT.trekker); }, u = stapNu(), vtOud = RIT.voortgang;
    if (zelfTerug() && !opWater()) { u = echtTerug(u, plek, verM > 0 ? verM : Infinity); if (RIT.voortgang !== vtOud) u = stapNu(); }   // 678/767
    RIT.sprong = u.sprong;
    if (!u.vanRoute) { RIT.goedT = nuT; RIT.opLijn = true; }
    var naar = RIT.vrij ? null : naarRoute(u, plek);   // 678/623: je bent nog niet op de route geweest
    RIT.voortgang = u.voortgang;
    ritTel(plek, u);
    u.voorbij.forEach(function (id) { RIT.gehad[id] = 'voorbij'; });
    u.bereikt.forEach(function (id) { RIT.gehad[id] = 'bereikt'; });
    navZet(u);
    if (u.bereikt.length) maatBereikt(u.bereikt);   // 678/573: ook op een vaste route allemaal: twee stops op een plek hebben elk hun verhaal
    kaartVolg(plek, nuT, u);
    if (RIT.vrij) {
      vrijPlek(plek); RIT.laatste = u; plekStand(u, plek);
      if (RIT.gedaan && RIT.gemeten) RIT.gedaan.setLatLngs(RIT.gemeten.lijn.map(function (p) { return [p.lat, p.lon]; }));   // zonder route: het spoor dat je echt ging, in grijs
      return;
    }
    if (RIT.trekker) {
      if (trekkerAf(u, plek)) { ritPlek({ lat: plek.lat, lon: plek.lon }); return; }   // de nieuwe lijn: meteen kijken waar je daarop bent
      navZet(u); naarZeg(naar); afBalkToon(naar ? null : u, plek); trekkerStand(u); if (naar) $('#ritStand').textContent = naar.tekst + ' Let op de borden.' + vooruitKijk(); klaarToon(!u.vanRoute && restM(u) <= 30); RIT.laatste = u; trekkerEr(u, plek); return;
    }
    if (RIT.afslagen) { if (keerNog(u)) strookToon(null); else afslagStand(u, plek); }
    var eindNaast = naastEind(u, plek);
    if (eindNaast) eindHier(u); else if (zelfTerug() || RIT.terugweg) terugAf(u, plek);   // 678/741
    if (eindNaast) navAan(false); else navZet(u);
    maxToon(u); naarZeg(naar);
    afBalkToon(naar || RIT.terugweg || eindNaast || RIT.achter ? null : u, plek);   // 678/623: nog niet begonnen op de route is iets anders dan eraf zijn
    var naam = function (id) { var s = RIT.stops.filter(function (x) { return x.id === id; })[0]; return s ? schermNaam(s) : id; };
    var volgt = eigenVolgende(u), staatEr = !$('#ritAan').hidden || (!$('#ritBoot').hidden && !$('#bootRest').hidden);   // 678/637: "Nog 1,3 km" staat al op het scherm: dan niet nog een keer
    $('#ritStand').textContent = eindNaast ? EIND_ZIN + (RIT.klok ? ' ' + klokZin() : '') : RIT.terugweg ? (RIT.opLijn ? TERUG_ZIN.af : TERUG_ZIN.begin) + wegZin(plek) : naar ? naar.tekst + (RIT.terugMis ? ' ' + RIT.terugMis + (opWater() ? ' ' + TERUG_ZIN.stip : '') : '') : u.vanRoute && RIT.vast && RIT.afFout ? 'Je bent van de route af. ' + RIT.afFout
      : RIT.achter ? 'Je bent van de route af.'
      : u.vanRoute ? 'Je bent van de route af (' + K.afstandTekst(u.afstand).replace('op ', '') + ' ernaast).' + (RIT.afFout ? ' ' + RIT.afFout : '')
      : volgt ? 'Volgende stop: ' + naam(volgt.id) + ', ' + K.afstandTekst(volgt.meter) + '.'
      : !bijEind(u) && !RIT.maat ? 'Dat was de laatste plek.' + (staatEr ? '' : ' Nog ' + K.afstandTekst(restM(u)).replace('op ', '') + ' tot het eind.')
      : !bijEind(u) ? (RIT.stops.length ? 'Dat was de laatste plek. ' : '') + 'De lijn brengt je ' + (RIT.maat.reis && !RIT.maat.reis.terug ? 'naar het eind' : 'terug') + (staatEr ? '' : ', nog ' + K.afstandTekst(RIT.cum[RIT.cum.length - 1] - u.voortgang).replace('op ', '')) + '.'
      : 'Je bent bij het eind van de route.' + (RIT.klok ? ' ' + klokZin() : '');
    if (voertuigNu === 'boot' && !naar && !u.vanRoute && u.volgende) $('#ritStand').textContent = bootVerhaalZin(u);
    klokToon(); flitsStand(u, plek); stilteStand(u); straksStand(u); plekStand(u, plek);
    // is het verhaal uit en ben je de plek al een eind voorbij, dan krijgt de kaart die ruimte terug
    if (u.bereikt.length) RIT.stopM = u.voortgang;
    if (!$('#ritStop').hidden && !$('#ritStop').classList.contains('open') && RIT.stopM != null && u.voortgang - RIT.stopM > PLEK_WEG_M && !bezigMetVerhaal() && !(RIT.wacht && RIT.wacht.length) && !meldtNu() && window.innerWidth < 1000) $('#ritStop').hidden = true;
    klaarToon(eindNaast || (!u.vanRoute && !u.volgende && bijEind(u)));
    RIT.laatste = u;
  }
  // 678/703: DE PLEK IS GROF. Meteen op het scherm dat hij nog niet precies is. Blijft dat een halve minuut zo (dat is wat "bij
  // benadering" doet), dan een keer per rit hardop en in beeld hoe je precieze locatie aanzet. Een wekker, want grove plekken komen zelden.
  var GROF_MS = window.__lrGrofMs || 30000, GROF_ZIN = 'Je plek is nog niet precies.', PRECIES_ZIN = 'Je plek is niet precies genoeg. Zet precieze locatie aan als je stilstaat.';
  function plekGrof() {
    if (!RIT.loopt) return;
    if (!RIT.grofKlok && !RIT.grofLang) RIT.grofKlok = setTimeout(grofLang, GROF_MS, RIT);
    // 678/728: een enkele grove plek haalt de aanwijzing niet van het scherm: pas de tweede achter elkaar (of als er nog niets goeds was)
    RIT.grofAantal = (RIT.grofAantal || 0) + 1;
    if (RIT.hier && RIT.grofAantal < 2 && !RIT.grofLang) return;
    $('#ritStand').classList.remove('dubbel');   // bij de trekker stond deze regel onzichtbaar onder de strook
    $('#ritStand').textContent = RIT.grofLang ? PRECIES_ZIN : GROF_ZIN;
  }
  function grofLang(rit) {
    if (RIT !== rit || !rit.loopt) return;
    rit.grofKlok = 0; rit.grofLang = true;
    $('#ritStand').classList.remove('dubbel'); $('#ritStand').textContent = PRECIES_ZIN; uitlegAan($('#ritStand'), 'precies'); rit.grofUitleg = true;
    if (!rit.grofGezegd) { rit.grofGezegd = true; zegAfslag(PRECIES_ZIN); }
  }
  // 678/843: de plek valt weg terwijl je rijdt. Met de telefoon in je zak zie je de zin op het scherm niet, dus na twintig seconden zonder plek
  // zegt ze het een keer hardop. Niet als je stilstaat (dan mist er niets), en pas opnieuw nadat er weer een goede plek was.
  var WEG_MS = window.__lrWegMs || 20000, WEG_ZIN = 'Ik zie even niet waar je bent. Ik blijf zoeken.';
  function plekWeg() {
    if (!RIT.hier || !(RIT.vLaatst > 0.6) || RIT.wegKlok || RIT.wegGezegd) return;
    RIT.wegKlok = setTimeout(function (rit) {
      if (RIT !== rit || !rit.loopt) return;
      rit.wegKlok = 0; rit.wegGezegd = true;
      $('#ritStand').classList.remove('dubbel'); $('#ritStand').textContent = WEG_ZIN; zegAfslag(WEG_ZIN);
    }, WEG_MS, RIT);
  }
  function plekScherp() {   // een goede plek, of de rit stopt
    if (!RIT) return;
    clearTimeout(RIT.wegKlok); RIT.wegKlok = 0; RIT.wegGezegd = false;
    clearTimeout(RIT.grofKlok); RIT.grofKlok = 0; RIT.grofLang = false; RIT.grofAantal = 0;
    if (RIT.grofUitleg) { RIT.grofUitleg = false; uitlegWeg(); }
  }
  // Hoe hard je nu gaat: wat de telefoon meldt, anders uit de vorige plek (niet elke telefoon meldt een snelheid).
  function snelheidNu(plek, nu) {
    var v = RIT.vorigeFix, uit = typeof plek.snelheid === 'number' && plek.snelheid >= 0 ? plek.snelheid : null;
    if (uit === null && v && nu - v.t >= 1000) uit = K.afstandM(v, plek) / ((nu - v.t) / 1000);
    if (!v || nu - v.t >= 1000) RIT.vorigeFix = { lat: plek.lat, lon: plek.lon, t: nu };
    if (uit !== null) RIT.snelheid = uit;
    return RIT.snelheid || 0;
  }
  // 678/609: blijft het lang stil tot het volgende verhaal, dan zegt de gids dat een keer. Zo weet je dat hij niet stuk is. Alleen in rust: geen verhaal,
  // geen rij, geen afslag die net klonk of zo komt, en pas als je echt onderweg bent.
  var STIL_RUST_M = { lopen: 60, fiets: 200, auto: 500, boot: 200, ov: 500 }, STIL_NA_MS = 6000;
  // Mag de gids nu uit zichzelf iets zeggen? Geen verhaal, geen rij, geen afslag die klinkt; en geen afslag die zo komt.
  function stemRust() { return !bezigMetVerhaal() && !afslagKlinkt() && !(RIT.wacht && RIT.wacht.length) && !meldtNu(); }
  function stemVrij() { return magKlinken('verhaal') && stemRust(); }
  // 678/624: een zin die best even kan wachten ("De camera-ogen staan aan."). Er wacht er nooit meer dan een, en na twintig tellen is hij niet meer nieuw.
  var RUSTIG_MS = window.__lrRustigMs || 20000, RUSTIG = null;
  function heelStil() { return Date.now() - (STEM.zegT || 0) > 1500 && stemRust() && !klinkt() && !(window.speechSynthesis && window.speechSynthesis.pending) && !afslagDichtbij(); }
  function zegRustig(tekst) { if (magKlinken('verhaal')) { RUSTIG = { tekst: tekst, tot: Date.now() + RUSTIG_MS }; rustigTik(); } }
  function rustigTik() {
    if (!RUSTIG) return;
    if (!RIT || !RIT.loopt || !magKlinken('verhaal') || Date.now() > RUSTIG.tot) { RUSTIG = null; return; }
    if (!heelStil()) return;
    var t = RUSTIG.tekst; RUSTIG = null; zeg(t);
  }
  setInterval(rustigTik, window.__lrHoudTikMs || 1000);
  function afslagDichtbij() { return (RIT.afslagen || (RIT.trekker && RIT.trekker.afslagen) || []).some(function (a) { var m = a.opMeter - RIT.voortgang; return m > 0 && m < (STIL_RUST_M[voertuigNu] || 200); }); }
  // 678/624: de balk als je van de route af bent: wat de app nu doet, en waar je route ligt. Pas als je er een keer op was (naar het begin rijden is niet
  // "van de route af"), en na twee plekken achter elkaar. De pijl wijst zoals de kaart eronder nu staat; de kant staat er ook in woorden bij.
  var AF_TEKEN = { pijl: '<path d="M24 4l15 17h-9v22H18V21H9z" fill="currentColor"/>', zoekt: '<path d="M39 24a15 15 0 1 1-5-11" fill="none" stroke="currentColor" stroke-width="6"/><path d="M40 4v14H26z" fill="currentColor"/>',
    keer: '<path d="M34 44V19a11 11 0 0 0-22 0v8" fill="none" stroke="currentColor" stroke-width="7"/><path d="M2 25h20L12 40z" fill="currentColor"/>',
    goed: '<path d="M8 25l11 11 21-24" fill="none" stroke="currentColor" stroke-width="7"/>' }, AF_NIEUW_MS = 8000;
  function afBalkWeg() { $('#afBalk').hidden = true; $('#ritStand').classList.remove('dubbel'); }
  function afBalkToon(u, plek) {
    if (!u) { afBalkWeg(); return; }
    var nu = Date.now(), nieuw = RIT.nieuwT && nu - RIT.nieuwT < AF_NIEUW_MS && !u.vanRoute;
    if (!u.vanRoute) RIT.opLijn = true;
    RIT.afN = u.vanRoute ? (RIT.afN || 0) + 1 : 0;
    if (!nieuw && !RIT.keer && !(u.vanRoute && RIT.opLijn && RIT.afN >= LW.AF_NA)) { afBalkWeg(); return; }
    var t = A.terug(RIT.lijn, RIT.cum, plek, RIT.voortgang), b = LW.afBalk(RIT.keer ? 'keer' : nieuw ? 'nieuw' : !RIT.trekker ? 'terug' : RIT.af && RIT.af.mis ? 'mis' : RIT.opnieuw && u.voortgang < 15 ? 'terug' : 'zoekt', u.vanRoute || !RIT.keer ? t.zin : '');
    if (RIT.terugMis && !RIT.trekker) b.doet = [RIT.terugMis, t.zin, opWater() ? TERUG_ZIN.stip : ''];   // 678/741: waarom er geen weg terug is
    b.doet = b.doet.filter(Boolean);   // 678/629: sta je naast de weg, dan ligt het begin van de nieuwe route een eindje verderop: de pijl wijst erheen, geen "ik zoek"
    var hoek = b.teken === 'pijl' ? A.peiling(plek, t.punt) - (RIT.gedraaid ? RIT.hoek : 0) : 0;
    $('#afBalkTeken').innerHTML = '<svg viewBox="0 0 48 48" width="56" height="56" style="transform:rotate(' + hoek.toFixed(0) + 'deg)">' + AF_TEKEN[b.teken] + '</svg>';
    $('#afBalkKop').textContent = b.kop; $('#afBalkDoet').replaceChildren.apply($('#afBalkDoet'), b.doet.map(function (z) { return el('span', z); }));
    $('#afBalk').hidden = false; $('#ritStand').classList.toggle('dubbel', !RIT.trekker);   // de regel eronder zegt hetzelfde: die blijft er voor wie met een schermlezer kijkt
  }
  // 678/624: "Straks: ...". Een keer per plek, alleen bij een plek met een verhaal dat je echt gaat horen, en alleen als het stil is.
  // 678/767: word je naar de route teruggebracht, dan is de app alleen navigatie: geen verhaal uit de rij, geen camera-tip, geen vraag.
  // Niets verdwijnt: ben je er weer, dan gaat alles verder. Waarschuwingen en wat je zelf aantikt blijven werken. Niet op het water.
  // Pas als hij je echt terugbrengt (er is een weg terug, of hij zegt waarom niet): een plek van een meter of zestig naast de lijn telt niet.
  function navZet(u) { navAan(!!u.vanRoute && !opWater() && !!(RIT.terugweg || RIT.terugMis || (RIT.hervat && RIT.opLijn))); if (!u.vanRoute) RIT.hervat = false; }
  // Een verhaal dat al klinkt stopt dan ook, meteen, en wacht (STEM.houd) tot je terug bent: dan gaat het verder bij de zin waar het was. De naam van een plek niet: die ben je dan voorbij.
  function navAan(ja) {
    var was = !!RIT.navAlleen, punt = !was && ja && !ZEG.bezig ? verhaalPunt() : null; RIT.navAlleen = ja;
    if (punt && !STEM.houd) { piep(false); stil(); STEM.houd = { punt: punt, sinds: Date.now() }; }
    if (was && !ja && STEM.houd) { if (STEM.houd.punt.naam) STEM.houd = null; else STEM.houd.sinds = Date.now(); }
  }
  function verhaalStops() { return RIT.sm.filter(function (x) { return !RIT.gehad[x.id] && RIT.stops.some(function (s) { return s.id === x.id && hoorbaar(s); }); }); }
  function straksStand(u) {
    if (instel('straks') !== 'aan' || u.vanRoute || !RIT.loopt || !LW.STRAKS_M[voertuigNu] || !magKlinken('verhaal') || !heelStil()) return;
    RIT.straks = RIT.straks || {};
    var id = LW.straks(verhaalStops(), u.voortgang, voertuigNu, RIT.straks); if (!id) return;
    RIT.straks[id] = 1; zeg('Straks: ' + zegNaam(RIT.stops.filter(function (s) { return s.id === id; })[0]) + '.');
  }
  // 678/624: een toilet of een eetplek vlakbij, alleen als je dat aanzette. Uit de lijst van de app zelf; je plek gaat nergens heen. Hooguit een per tien
  // minuten, en niet als er zo een verhaal komt. Op het scherm staat hij twaalf tellen, ook als het geluid uit staat.
  var NOEM = { t: 0, tot: 0, tekst: '', rit: null }, NOEM_TOON_MS = 12000;
  function plekStand(u, plek) {
    var nu = Date.now(), r = RIT;
    if (instel('plekken') !== 'aan' || !r.loopt || r.trekker || r.ov || !LW.DICHTBIJ[voertuigNu]) return;
    if (NOEM.rit === r && nu < NOEM.tot && !u.vanRoute) { $('#ritStand').textContent = NOEM.tekst; return; }
    if (u.vanRoute || (NOEM.t && nu - NOEM.t < LW.PLEK_ELKE_MS)) return;
    if (r.noemVan !== r.lijn) {
      var lijn = r.lijn; r.noemVan = lijn; r.noem = null; r.noemGehad = r.noemGehad || {};
      soortData().then(function (d) { if (r.lijn === lijn) r.noem = r.vrij ? d : LW.langs(d, lijn, voertuigNu, VZ.bijLijn); }, function () { /* zonder de lijst noemt hij niets */ });
    }
    if (!r.noem || !heelStil() || verhaalStops().some(function (x) { var m = x.meter - u.voortgang; return m > 0 && m < LW.STRAKS_M[voertuigNu][1]; })) return;
    var x = LW.plekNu(r.vrij ? LW.rondom(r.noem, plek, voertuigNu) : r.noem, u.voortgang, voertuigNu, r.noemGehad, NOEM.t ? nu - NOEM.t : Infinity); if (!x) return;
    r.noemGehad[x.id] = 1; NOEM = { t: nu, tot: nu + NOEM_TOON_MS, tekst: LW.plekZin(x, x.m - u.voortgang), rit: r };
    $('#ritStand').textContent = NOEM.tekst; zeg(NOEM.tekst);
  }
  var LAATST_M = { lopen: 800, fiets: 2000, auto: 5000, boot: 2000 }, LAATST_ZIN = 'Dit was het laatste verhaal op deze route.';
  // 678/629: na het laatste verhaal zegt de gids dat er geen meer komt, als je nog een eind moet.
  function laatsteStand(u) {
    if (RIT.laatsteGezegd || !(RIT.echt && RIT.echt.length) || verhaalStops().length || !LAATST_M[voertuigNu] || restM(u) < LAATST_M[voertuigNu]) return;
    // 678/637: het laatste verhaal klinkt hier vaak nog. Vroeger verliep de zin dan (na twintig tellen) en hoorde je hem nooit: nu wacht hij tot het echt stil is.
    if (!heelStil()) return;
    var min = ST.nogMinuten(restM(u), gaatMs());
    RIT.laatsteGezegd = true; zeg(LAATST_ZIN + (min ? ' Het is nog ongeveer ' + (min >= 60 ? S.duur(min * 60) : min + ' minuten') + ' tot het eind.' : ''));
  }
  function stilteStand(u) {
    var v = voertuigNu, nu = Date.now();
    if (instel('stilte') === 'aan' && !u.vanRoute && u.voortgang >= 30) laatsteStand(u);
    if (instel('stilte') !== 'aan' || u.vanRoute || !u.volgende || u.voortgang < 30 || !stemVrij()) { RIT.stilVan = 0; return; }
    if (!RIT.stilVan) RIT.stilVan = nu; if (nu - RIT.stilVan < STIL_NA_MS) return;
    if (afslagDichtbij()) return;
    var s = null, stop = null; RIT.sm.forEach(function (x) { if (RIT.gehad[x.id] || x.meter <= u.voortgang || (s && s.meter <= x.meter)) return; var y = RIT.stops.filter(function (z) { return z.id === x.id; })[0]; if (y && hoorbaar(y)) { s = x; stop = y; } });
    if (!s || RIT.stilGezegd === s.id) return;
    var min = O.stilteMin(s.meter - u.voortgang, gaatMs(), v); if (!min) return;
    RIT.stilGezegd = s.id; zeg((min < 60 ? 'De komende ' + min + ' minuten' : 'Ongeveer ' + S.duur(Math.round(min / 15) * 900) + ' lang') + ' is er geen verhaal. Het volgende is bij ' + zegNaam(stop) + '.');
  }
  // je rijrichting, een keer per plek. 678/790: ook als de kaart niet geladen is, en voor we kijken of je terug bent
  function koersTel(plek) { if (RIT.koersPlek !== plek) { RIT.koersPlek = plek; RIT.koers = O.koers(RIT.koers, plek); } }
  function kaartVolg(plek, nuT, u) {
    if (RIT.kaart && window.L) {
      // de kaart volgt je: bij de eerste plek inzoomen op de straat, daarna jou in het midden houden
      RIT.plek = { lat: plek.lat, lon: plek.lon };
      koersTel(plek);
      if (!RIT.ik) {
        RIT.ik = window.L.circleMarker([plek.lat, plek.lon], { radius: 10, color: '#fff', weight: 3, fillColor: '#1A73E8', fillOpacity: 1 }).addTo(RIT.kaart);
        if (RIT.volg === undefined) RIT.volg = true;
        kaartStand();
        if (RIT.volg) RIT.kaart.setView([plek.lat, plek.lon], O.zoom(voertuigNu, instel('dichtbij')), { animate: false });
      } else {
        RIT.ik.setLatLng([plek.lat, plek.lon]);
        kaartStand();
        if (RIT.volg) { rijZoom(plek, nuT, u); RIT.kaart.panTo([plek.lat, plek.lon], { animate: false }); }   // sleep je de kaart weg, dan blijft hij staan tot "Volg mij"
      }
      ikPijl(); gedaanToon(u);
    }
  }
  // 678/586: "Je bent bij het eind" is pas waar als je er bent: hoogstens vijftig meter ervoor, en niet zolang er nog een afslag komt.
  function restM(u) { return RIT.cum[RIT.cum.length - 1] - u.voortgang; }
  function bijEind(u) {
    var r = restM(u), nog = (RIT.afslagen || []).some(function (a) { return a.soort !== 'aankomst' && a.soort !== 'kijk' && a.opMeter > u.voortgang + 2; });
    return r <= 15 || (r <= 50 && !nog);
  }
  // 678/767: je parkeert naast het eind, of je staat er een straat vandaan: dan ben je er, en stuur ik je niet meer weg. Pas als je weer een eind wegrijdt.
  // 678/767 en 678/790: BEN JE ECHT WEER OP DE ROUTE? Breng ik je terug, dan ben je er pas als je er echt op RIJDT: op die weg, in de goede richting. Langs een kruispunt van de
  // route komen telt niet, een straat ernaast ook niet, en vijftig meter voor de bocht ook niet: dan verdween de laatste bocht, en wees de pijl van de route de verkeerde kant op.
  //  1. je reed de weg terug uit, tot voorbij zijn laatste bocht (`NA_BOCHT_M`); of
  //  2. je rijdt zelf een stuk over de route mee (`STUK_M`), minstens drie plekken. Ligt dat stuk ver vooruit, dan een veel langer stuk (`STUK_VER_M`): anders vielen er
  //     tientallen kilometers met verhalen weg omdat een later stuk van de route over dezelfde weg gaat; of
  //  3. je staat (bijna) stil, op de route zelf en niet vlak voor die laatste bocht.
  // Tot dan is alles alsof je er nog af bent: de voortgang schuift niet op en er gaat geen plek af.
  var TERUG_OP_M = 25, OP_M = 15, STUK_M = { wandelen: 15, fietsen: 25, auto: 40 }, STUK_VER_M = { wandelen: 250, fietsen: 600, auto: 1500 }, NA_BOCHT_M = { wandelen: 6, fietsen: 8, auto: 12 };
  // Bracht ik je naar een punt verderop, en sta je daar op de lijn, dan zoeken we vanaf daar: K.opLijn kijkt anders anderhalve kilometer vooruit en vindt je niet.
  function vanafM(plek) {
    var t = RIT.terugweg, m = t ? t.aanM - 50 : 0;
    return t && zelfTerug() && m > RIT.voortgang + 1000 && R.dichtst(RIT, plek, m, Math.min(m + 250, RIT.cum[RIT.cum.length - 1])).afstand <= TERUG_OP_M ? m : RIT.voortgang;
  }
  // Loopt de rest van de weg terug, vanaf meter `m`, over de route zelf (je keerde, en rijdt hem nu de goede kant op)? Vlak voor zijn laatste bocht telt dat niet: dan wacht hij tot je die hebt.
  var REST_MIN_M = { wandelen: 30, fietsen: 30, auto: 60 };
  function overRoute(t, m, u) {
    if (t.lang - m < REST_MIN_M[RIT.vervoer || rijdtAls()] || Math.abs((t.aanM - u) - (t.lang - m)) > 30) return false;
    for (var q = m; q < t.lang; q += 25) if (K.afstandM(puntOp(q, t.lijnV, t.cumV), puntOp(Math.min(t.aanM, u + q - m))) > 6) return false;
    return true;
  }
  var ELDERS_M = 500, OVERNIEUW_M = 1500;   // zoveel route rijd je hoogstens opnieuw omdat je er vanzelf weer op kwam
  function nogEraf(u) { return Object.assign({}, u, { vanRoute: true, voortgang: RIT.voortgang, bereikt: [], voorbij: [] }); }
  function echtTerug(u, plek, verM) {
    var t = RIT.terugweg, weg = !!(t || RIT.terugMis), vt = RIT.voortgang, v = RIT.vervoer || rijdtAls(), eind = RIT.cum[RIT.cum.length - 1];
    if (RIT.achter) { RIT.goed = null; return Object.assign(nogEraf(u), { sprong: 0 }); }
    // 678/811: rijd je op een heel ander stuk van de route, veel later of allang gehad, dan ben je bij het stuk waar je was gewoon eraf
    function elders() { RIT.elders = u.elders || u.meter < vt - ELDERS_M ? (RIT.elders || 0) + 1 : 0; return RIT.elders >= 3; }
    var geloofd = RIT.sprong > 0 && !u.sprong && u.meter > vt + verM;   // K.volgLijn gelooft dat je op een veel later stuk rijdt
    if (u.vanRoute || (!weg && !geloofd && !elders())) { RIT.goed = null; return u; }   // een of twee losse plekken bij een later stuk (een sprongetje van de telefoon) zijn nog niet eraf
    // bij een rondje ligt het eind vlak bij het begin: wie net begon is nooit opeens bij het eind
    if ((u.sprong || geloofd) && vt < eind / 4 && K.afstandM(RIT.lijn[0], RIT.lijn[RIT.lijn.length - 1]) < 300 && R.dichtst(RIT, plek, vt, eind).meter > eind / 2) { RIT.goed = null; return Object.assign(nogEraf(u), { sprong: 0 }); }
    if (u.sprong) { RIT.goed = null; return nogEraf(u); }
    var s = typeof plek.snelheid === 'number' ? plek.snelheid : RIT.snelheid || 0, k = rijKoers(), r = k === null ? null : K.richtingen(RIT.lijn, RIT.cum, plek, k, u.afstand + 5), rijdt = s > 1 && !!r;
    var mee = !r || r.mee.length > 0, bij = u.afstand <= Math.max(OP_M, Math.min(35, 1.2 * (plek.nauwkeurig || 0))), ver = u.meter > Math.max(vt, t ? t.aanM : 0) + A.SLA_M[v], op = t && terugOp(t, plek, Date.now());
    var nog = Object.assign(nogEraf(u), { sprong: u.meter > vt + verM ? K.SPRONG_KEREN : 0 });
    if (!bij || (rijdt && !mee && r.tegen.length)) { RIT.goed = null; return nog; }
    var uit = t && op.afstand <= TERUG_OP_M && op.meter >= Math.min(t.lang + NA_BOCHT_M[v], t.cumV[t.cumV.length - 1] - 1) && (!rijdt || mee), g = RIT.goed;
    // rijd je nog op de weg terug zelf, dan is dit een straat naast de route (de overkant van een gracht). Loopt de weg terug daar over de route zelf, dan ben je er gewoon
    var begin = !RIT.opLijn && s <= 1 && u.afstand <= 10;   // je moest er nog heen, en nu sta je op de route: klaar om te beginnen
    var over = !!t && op.meter < t.lang && overRoute(t, op.meter, u.meter);
    if (!uit && !begin && t && op.afstand <= u.afstand + 5 && op.meter < t.lang && !over) { RIT.goed = null; return nog; }
    if (!g || u.meter < g.m - 10) g = RIT.goed = { m: u.meter, n: 0 };
    if (!rijdt || mee) g.n++;
    var stuk = g.n >= 3 && u.meter - g.m >= (ver ? STUK_VER_M : STUK_M)[v], stil = !ver && s <= 1 && u.afstand <= 10 && (!t || op.meter >= t.lang - 3 || K.afstandM(plek, t.lijn[t.lijn.length - 1]) > 30);
    if ((!uit && !stuk && !stil && !begin) || (!over && u.meter < Math.min(vt, t ? t.aanM : vt) - OVERNIEUW_M)) return nog;
    if (u.meter < vt - (over ? 5 : 100)) zetTerug(u.meter);   // je kwam er eerder op dan waar je eraf ging: dat stuk rijd je nog een keer, met zijn afslagen
    if (u.meter > vt + A.SLA_M[v]) RIT.weerVerval = vervalt(vt, u.meter);   // sla je iets over, dan hoor je dat
    // een afslag die voor het punt ligt waar je erop kwam klopt alleen van de andere kant: die telt niet meer. Wat je over de volgende al hoorde ook niet nog een keer
    RIT.vanafM = uit ? t.aanM + 6 : stuk ? g.m : u.meter;
    if (uit) t.afslagen.forEach(function (a, i) { if (a.van != null && t.gezegd[i]) RIT.gezegdAf[a.van] = Math.max(RIT.gezegdAf[a.van] || 0, t.gezegd[i]); });
    if (uit && afslagKlinkt()) RIT.afZei = null;
    RIT.goed = null; return Object.assign({}, u, { sprong: 0 });
  }
  // De voortgang terug naar meter `m`. Wat je al hoorde blijft gehoord; de afslagen die nu weer komen zeggen we opnieuw.
  function zetTerug(m) {
    if (!(m < RIT.voortgang)) return;
    RIT.voortgang = m; RIT.sprong = 0; RIT.vanafM = 0;
    (RIT.afslagen || []).forEach(function (a, i) { if (a.opMeter > m && RIT.gezegdAf) delete RIT.gezegdAf[i]; });
  }
  // 678/767: DE ROUTE ACHTERSTEVOREN. Je zit op de lijn, maar je rijdt hem terug: dan schuift de voortgang niet op en was het kilometers stil. Drie plekken achter elkaar
  // tegen de lijn in, samen 150 meter, en nergens een stuk dat jouw kant op gaat (heen en terug over dezelfde weg): dan ben je van de route af, en moet je keren.
  // Rijd je weer de goede kant op, dan gaat de route verder vanaf waar je dan bent.
  var TEGEN_M = 150, TEGEN_KEREN = 3;
  function tegenTel(plek) {
    if (!zelfTerug() || opWater() || !RIT.opLijn || plek.nauwkeurig > (AF_NAUW_M[voertuigNu] || 30) || plek.snelheid < 0.5) return;
    var g = RIT.tegen || (RIT.tegen = { van: plek, m: 0, n: 0, mee: 0 }), d = K.afstandM(g.van, plek), vt = RIT.voortgang;
    if (d < Math.max(15, plek.nauwkeurig || 0)) return;
    var koers = A.peiling(g.van, plek), r = K.richtingen(RIT.lijn, RIT.cum, plek, koers, 60); r.tegen = r.tegen.filter(function (m) { return m <= vt + 300; });   // 678/811: een later stuk van de route over dezelfde weg telt niet: daar rijd je niet terug, daar ben je eraf
    g.van = { lat: plek.lat, lon: plek.lon };
    if (RIT.achter) {
      var tot = Math.max(vt + 300, RIT.terugweg ? RIT.terugweg.aanM + 200 : 0), op = r.mee.filter(function (m) { return m <= tot; });
      g.mee = op.length ? g.mee + 1 : 0;
      if (g.mee >= 2) { RIT.achter = false; g.m = g.n = 0; zetTerug(Math.max.apply(null, op)); }
      else if (!r.mee.length && !r.tegen.length && K.opLijn(RIT.lijn, RIT.cum, plek, vt).afstand > 60) { RIT.achter = false; g.m = g.n = 0; }   // nu ook echt van de lijn af: de gewone weg terug
      return;
    }
    if (RIT.terugweg || RIT.terugMis) {   // ik breng je al terug: soms rijd je dan een stukje tegen de route in, op weg naar het punt waar je hem oppakt
      g.m = g.n = 0;
      // rijd je de goede kant op over een stuk dat je al had, vlak voor waar je eraf ging: dan ben je er weer
      var had = K.richtingen(RIT.lijn, RIT.cum, plek, koers, TERUG_OP_M).mee.filter(function (m) { return m < vt && m > vt - 1500; });
      g.mee = had.length && !r.tegen.length ? g.mee + 1 : 0; if (g.mee >= 2) { g.mee = 0; zetTerug(Math.max.apply(null, had)); }
      return;
    }
    if (r.tegen.length && !r.mee.some(function (m) { return m >= vt - TEGEN_M - g.m; })) { g.n++; g.m += d; RIT.sprong = 0; }
    else if (r.mee.length || !r.tegen.length) g.m = g.n = 0;
    if (g.n >= TEGEN_KEREN && g.m >= TEGEN_M) { RIT.achter = true; g.mee = 0; }
  }
  var EIND_ZIN = 'Je bent bij het eind van de route.', EIND_M = { wandelen: 80, fietsen: 120, auto: 150 };
  function naastEind(u, plek) {
    var m = EIND_M[RIT.vervoer || rijdtAls()];
    if (!u.vanRoute || !RIT.opLijn || !m || opWater() || !zelfTerug() || RIT.cum[RIT.cum.length - 1] < 4 * m) { if (!u.vanRoute) RIT.eindNaast = false; return false; }
    RIT.eindNaast = !RIT.achter && restM(u) <= m && K.afstandM(plek, RIT.lijn[RIT.lijn.length - 1]) <= m * (RIT.eindNaast ? 2 : 1);
    return RIT.eindNaast;
  }
  function eindHier(u) {
    terugWeg(); RIT.terugMis = ''; RIT.afFout = ''; terugStreep(null); strookToon(null); RIT.af = null;
    if (RIT.eindGezegd) return;
    RIT.eindGezegd = true; zegAfslag(EIND_ZIN);
    // het verhaal van je bestemming hoort bij het eind van de lijn: ook als je er net naast staat
    var ids = RIT.stops.filter(function (s) { return s.eind && !RIT.gehad[s.id]; }).map(function (s) { return s.id; });
    ids.forEach(function (id) { RIT.gehad[id] = 'bereikt'; }); RIT.navAlleen = false; if (ids.length) maatBereikt(ids);
  }
  var PLEK_WEG_M = 250;
  // Aan het eind: een knop, zonder vraag. 678/844: tikt niemand, dan stopt de rit na tien minuten bij het eind vanzelf, zodat je plek en het scherm
  // niet de hele middag aan blijven. Niet tijdens een verhaal en niet als er nog vragen van de speurtocht open staan.
  var EIND_UIT_MS = window.__lrEindUitMs || 600000;
  function klaarToon(ja) {
    var aan = !!(ja && RIT && RIT.loopt); $('[data-knop="ritKlaar"]').hidden = !aan;
    if (!RIT) return;
    if (!aan) { clearTimeout(RIT.eindKlok); RIT.eindKlok = 0; } else if (!RIT.eindKlok) RIT.eindKlok = setTimeout(eindUit, EIND_UIT_MS, RIT);
  }
  function eindUit(rit) {
    if (RIT !== rit || !rit.loopt) return;
    if (bezigMetVerhaal() || (rit.wacht && rit.wacht.length) || $('#rit').hidden || (rit.sp && rit.vragen && rit.sp.open.length)) { rit.eindKlok = setTimeout(eindUit, Math.min(EIND_UIT_MS, 60000), rit); return; }
    ritEinde();
  }
  // Op maat liggen plekken soms vlak naast elkaar. Een verhaal gaat dan voor, en een verhaal dat nog klinkt wordt niet
  // afgekapt voor een naam: die komt er stil onder te staan.
  // 678/554: een verhaal dat nog klinkt wordt NOOIT afgekapt. Een verhaal dat daarna aan de beurt is (van de volgende plek,
  // of een tweede verhaal van dezelfde plek) wacht in de rij; een plek met alleen een naam komt er stil onder te staan.
  function maatBereikt(ids) {
    var s = ids.map(function (id) { return RIT.stops.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    if (!s.length) return;
    s.forEach(function (x) { KL.bij(RIT.klok, x.id, schermNaam(x), Date.now()); }); klokToon();
    // 678/637: een verhaal van onderweg alleen als het nog past; en geen verhaal vlak voor een afslag (dan wacht het in de rij)
    s = s.filter(function (x) { return extraMag(x, hoorbaar(x)); }); if (!s.length) return;
    s.sort(function (a, b) { return (a.extra ? 1 : 0) - (b.extra ? 1 : 0); });
    var metVerhaal = s.filter(hoorbaar), eerst = null;
    if (RIT.navAlleen) { metVerhaal.forEach(function (x) { zetInRij(x, 0); }); return; }   // 678/767: eerst terug op de route
    if (bezigMetVerhaal() || meldtNu() || (metVerhaal.length && !verhaalMag())) metVerhaal.forEach(function (x) { zetInRij(x, 0); });
    else {
      // zonder verhaal: een punt dat je zelf koos gaat voor een naam van de lijst (678/568), anders de laatste
      eerst = metVerhaal[0] || s.filter(function (x) { return x.eigen; })[0] || s[s.length - 1];
      toonStop(eerst.id);
      zetInRij(eerst, 1);
      metVerhaal.slice(1).forEach(function (x) { zetInRij(x, 0); });
    }
    var ook = s.filter(function (x) { return x !== eerst && !hoorbaar(x); }).map(schermNaam);
    if (ook.length) $('#ritStopOok').textContent = 'Ook hier: ' + ook.join(', ') + '.';
  }
  var HERVAT_MS = 20000;
  var WACHT_TIK_MS = window.__lrWachtTikMs || 1500;
  // 678/559: wie aan het melden is ("Klopt dit niet?" staat open), meldt het verhaal dat hij ZAG. Zolang die keuze open
  // staat komt er geen ander verhaal op het scherm: de rij wacht. Een halve minuut niets gekozen (gerekend vanaf het moment
  // dat het verhaal uit is) = de keuze gaat dicht en de rij loopt door, zodat een vergeten keuze de rit niet stil maakt.
  function foutWachtMs() { return window.__lrFoutWachtMs || 30000; }
  function meldtNu() { return !$('#ritStop').hidden && !$('#foutKeuze').hidden; }
  function bezigMetVerhaal() { return !!ZEG.bezig || vraagStaatOpen() || !!(RIT && RIT.verhaal && (STEM.houd || Date.now() < (RIT.leesTot || 0) || klinkt() || (window.speechSynthesis && window.speechSynthesis.pending))); }
  function zetInRij(s, vanaf) {
    RIT.wacht = RIT.wacht || [];
    hoorbaarLijst(s).slice(vanaf).forEach(function (v) {
      if (!RIT.wacht.some(function (w) { return w.s === s && w.v === v; })) RIT.wacht.push({ s: s, v: v });
    });
    RIT.wacht = RIT.wacht.filter(function (w) { return !w.s.extra; }).concat(RIT.wacht.filter(function (w) { return w.s.extra; }));   // de route zelf gaat voor
    if (RIT.wacht.length && !RIT.wachtKlok) RIT.wachtKlok = setInterval(wachtTik, WACHT_TIK_MS);
    toonWacht();
  }
  function toonWacht() {
    var namen = [];
    ((RIT && RIT.wacht) || []).forEach(function (w) {
      var n = w.s === RIT.stop ? 'nog een verhaal over deze plek' : schermNaam(w.s);
      if (namen.indexOf(n) < 0) namen.push(n);
    });
    $('#ritWacht').textContent = namen.length ? 'Hierna: ' + namen.join(', ') + '.' : '';
  }
  function wachtTik() {
    if (!RIT || !RIT.wacht || !RIT.wacht.length) { if (RIT && RIT.wachtKlok) { clearInterval(RIT.wachtKlok); RIT.wachtKlok = null; } return; }
    if (RIT.rust > 0) { RIT.rust--; return; }   // een verhaal dat net begon heeft even nodig voor het "klinkt"
    if (RIT.navAlleen || (RIT.hervat && !RIT.laatste && Date.now() - RIT.hervat < HERVAT_MS) || bezigMetVerhaal()) return;   // 678/767: na herladen eerst weten of je op de route bent
    if (meldtNu()) {
      var nu = Date.now();
      if (!RIT.foutSinds) RIT.foutSinds = nu;
      if (nu - RIT.foutSinds < foutWachtMs()) return;
      $('#foutKeuze').hidden = true;
    }
    RIT.foutSinds = 0;
    RIT.wacht = RIT.wacht.filter(function (w) { return extraMag(w.s, w.v); }); if (!RIT.wacht.length) { toonWacht(); return; }
    if (!verhaalMag()) return;
    var w = RIT.wacht.shift();   // melden kan alleen bij het verhaal dat nu op het scherm staat: wat in de rij staat is nooit gemeld
    toonStop(w.s.id, w.v, plekVoorbij(w.s) && !(RIT.stop === w.s && RIT.verhaal));
  }
  // 678/637: `laat` = je bent deze plek al ruim voorbij (het verhaal wachtte op iets anders). Dan zegt de gids dat eerst, zodat het niet klinkt alsof je er staat.
  function toonStop(id, welk, laat) {
    var s = RIT.stops.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    var v = welk || hoorbaar(s);
    RIT.rust = 2;
    RIT.stop = s; RIT.verhaalVan = v;
    $('#ritStop').hidden = false;
    $('#ritStopNaam').textContent = (s.extra ? 'Onderweg: ' : '') + schermNaam(s);
    $('#ritStopSoort').textContent = (s.extra ? 'Deze plek hoort niet bij de route. Je komt er wel langs.' : '') + (laat ? (s.extra ? ' ' : '') + 'Hier was je net.' : '');
    if (!RIT.vrij && !s.extra && naast(s, RIT.lijn, RIT.cum)) $('#ritStopSoort').appendChild(el('span', NAAST_ZIN, { class: 'naastZin' }));
    stopTekst(s, v);
    $('#ritStopOok').textContent = '';
    $('[data-knop="ritLuister"]').hidden = !v;
    $('[data-knop="fout"]').hidden = !v; $('[data-knop="ander"]').hidden = !v;
    $('[data-knop="onthoud"]').hidden = !v; if (v) onthoudZet($('[data-knop="onthoud"]'), sterren().indexOf(sleutelVan(s, v)) >= 0);
    $('#foutKeuze').hidden = true;
    $('#foutKlaar').hidden = !s.verhalen.some(function (x) { return gemeld[sleutelVan(s, x)]; });   // alleen als JIJ hier een verhaal meldde
    // niet hardop: dan staat de tekst meteen open. En las je al mee bij deze plek, dan blijft het open voor het volgende verhaal.
    leesZet((!!v && !magKlinken('verhaal')) || (RIT.leesBij === s.id && $('#ritStop').classList.contains('open')));
    RIT.leesBij = s.id;
    RIT.verhaal = v ? inTaal(v).tekst : '';
    if (v) telGehoord(s, v);
    RIT.leesTot = 0;
    if (v && magKlinken('verhaal')) {
      if (laat) {   // zoals de startzin: het verhaal sluit erachter aan, een echte afslag gaat voor
        var lz = 'Nog even over ' + zegNaam(s) + '. Daar was je net.'; stil(); telefoonStem(lz); STEM.bron = 'afslag'; STEM.zegT = Date.now(); STEM.afslagTot = Date.now() + Math.max(2000, lz.length * 90 / tempoNu());
        startVerhaal(sleutelVan(s, v), RIT.verhaal, { naAfslag: STEM.afslagTot, hervat: true });
      } else luister();
    } else if (v) { if (STEM.verhaal) helemaalStil(); RIT.leesTot = Date.now() + (window.__lrLeesMs || I.leesMs(v.tekst)); }   // niet hardop: dan heb je tijd om te lezen
    else if (RIT.maat || s.tussen) {   // op maat (en bij je eigen tussenstop op een vaste route, 678/626) klinkt zonder goedgekeurd verhaal alleen de naam
      // 678/566: dezelfde naam (twee stops aan dezelfde dijk of polder) klinkt in een rit maar een keer; op het scherm staan ze allebei
      var nm = zegNaam(s);
      RIT.naamGezegd = RIT.naamGezegd || {};
      // 678/637: een los woord ("It Skar") zegt niets: een hele zin wel
      var nz = s.tussen ? (s.naam === 'Tussenstop' ? 'Je bent bij je tussenstop.' : 'Je bent bij je tussenstop, ' + nm + '.') : s.eigen ? 'Je bent bij ' + nm + '.' : 'Je komt langs ' + nm + '.';
      if (!RIT.naamGezegd[nm] && magKlinken('verhaal')) { stil(); telefoonStem(nz, { naam: nm, tekst: nz, vol: nz, basis: 0 }); }   // "gezegd" is hij pas als hij uitgesproken is
    }
    toonWacht();
  }
  // ---- Stap 5: de stem. Een verhaal klinkt met zijn VASTE audiobestand als de bouw er een aan koppelde. Laadt dat niet,
  // start het niet of duurt het te lang, dan leest de telefoon het verhaal voor: de telefoonstem is de reserve, het blijft
  // nooit stil. Het bestand wordt eerst helemaal opgehaald (dat werkt ook zonder bereik, uit Download voor onderweg) en
  // dan pas afgespeeld. Er is EEN speler; stil() maakt alles stil, de vaste stem en de telefoonstem.
  // ---- 678/562: de afslagen op een rit die de planner uitrekende (een rondje, van-naar). WAAR ze zijn en WANNEER ze gezegd
  // worden rekent afslag.js; hier staat alleen het scherm en de stem. Tijdens een verhaal klinkt er een PIEP en loopt het
  // verhaal door (de afslag staat dan groot op het scherm); zonder verhaal wordt de afslag gezegd. Twee piepjes = de laatste
  // waarschuwing. Een verhaal dat begint terwijl een afslag gezegd wordt kapt hem niet af: het sluit achteraan (stil()).
  var A = window.LRAfslag;

  // ---- 678/564: onderweg. Het scherm blijft aan, de kaart volgt je en draait mee, en met de telefoon in je zak is het scherm
  // zwart. WAT de goede stand is rekent onderweg.js; hier staat het scherm. Alles wat je hier instelt wordt onthouden
  // (lrnieuw_scherm, lrnieuw_kaart_draait: 'aan' of 'uit'; niets gekozen = de goede stand voor je voertuig).
  var O = window.LROnderweg, LW = window.LRLangs;
  var SCHERM_SLEUTEL = 'lrnieuw_scherm', DRAAIT_SLEUTEL = 'lrnieuw_kaart_draait';
  function lees(sleutel) { try { return localStorage.getItem(sleutel) || ''; } catch (e) { return ''; } }
  function bewaar(sleutel, waarde) { try { localStorage.setItem(sleutel, waarde); } catch (e) { /* dan geldt het tot je de pagina sluit */ } }
  // 678/570: de instellingen. Wat er mag en waarmee het begint staat in instel.js; hier alleen bewaren, tekenen en gebruiken.
  // `stil` (Geluid uit, achter Meer) geldt voor deze rit: een volgende rit praat weer, anders lijkt de gids stuk.
  var I = window.LRInstel, INST = { stil: false, terug: null, stemmen: [] };
  function instel(id) { return I.schoon(id, lees(I.een(id).sleutel)); }
  function klinkStand() { return { stil: INST.stil, verhalen: instel('verhalen'), afslagen: instel('afslagen'), piep: instel('piep') }; }
  function magKlinken(soort) { return I.magKlinken(soort, klinkStand()); }
  function tempoNu() { return I.tempo(lees(I.een('tempo').sleutel)); }
  function alleStemmen() { try { return (window.speechSynthesis && window.speechSynthesis.getVoices && window.speechSynthesis.getVoices()) || []; } catch (e) { return []; } }
  function helemaalStil() { STEM.verhaal = STEM.verhaal || {}; STEM.afslagTot = 0; stil(); }   // ook een afslag die nu gezegd wordt
  function geluidToon() {
    zetSchakel('geluid', !INST.stil);
    $('#zakZin').textContent = 'In je zak wordt het scherm zwart. ' + (INST.stil ? 'Het geluid staat uit: je hoort dan niets.' : 'De gids praat door.');
    $('#ritStil').hidden = !(INST.stil && RIT && RIT.loopt);
  }
  // De tekst bij een stop: een verhaal in zijn eigen taal, of een zin van de app.
  function stopTekst(s, v) {
    var t = $('#ritStopTekst'), x = v && inTaal(v);
    if (v) eigenTekst(t, x);
    else stopZin(s.plaats ? 'Een plaats op je weg. Verhalen over deze plaats vind je onder Plaatsen.' : 'Bij deze stop staat nog geen verhaal met een bron.');
    var br = $('#ritStopBron'); br.replaceChildren.apply(br, v ? (x.taal !== TL.taal() ? [ALLEEN_NL + ' '] : []).concat(bronDelen(v.bron)) : []);
  }
  // Een andere taal gekozen: wat er staat gaat mee, en een verhaal dat nog klinkt stopt (het zou in de oude taal verder praten).
  function taalWissel() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-taal]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-taal') === TL.taal() ? 'true' : 'false'); });
    var klonk = !!(RIT && RIT.loopt && RIT.stop && STEM.verhaal && !STEM.verhaal.naam && bezigMetVerhaal());
    if (STEM.verhaal) helemaalStil();
    if (PAG && !$('#vel').hidden) toonPagina(PAG.soort, PAG.slug, true);
    if (RIT && RIT.stop) { stopTekst(RIT.stop, RIT.verhaalVan); RIT.verhaal = RIT.verhaalVan ? inTaal(RIT.verhaalVan).tekst : ''; }
    allesToon(); ophaalToon();
    if (!$('#instel').hidden) stemmenToon();
    if (klonk && magKlinken('verhaal')) luister();   // 678/629: hetzelfde verhaal, opnieuw in de nieuwe taal
  }
  function taalKies(id) {
    taalMeld('');
    TL.kies(id).then(function (goed) { if (!goed) taalMeld('Deze taal is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function taalMeld(z) { Array.prototype.forEach.call(document.querySelectorAll('.taalZin'), function (p) { p.textContent = z; }); }
  function geluidWissel() { INST.stil = !INST.stil; if (INST.stil) { onthoudStem(); helemaalStil(); } else stemWeer(); geluidToon(); }
  var PROEFZIN = 'Dit is mijn stem. Welkom in Stavoren.';
  function proefzin() {
    if (!window.speechSynthesis) { $('#instelStemZin').textContent = 'Deze telefoon kan niet voorlezen.'; return; }
    helemaalStil(); telefoonStem(PROEFZIN);
  }
  // 678/597: een donker scherm als het buiten donker is. De zonnestand rekent de telefoon zelf uit (trekkerroute.js), bij jou in de buurt als er een rit loopt.
  var NACHT = null, HIER_DAG = { lat: 52.885, lon: 5.36 };
  function nachtZet() {
    var p = (RIT && RIT.hier) || HIER_DAG, ja = I.donker(lees(I.een('nacht').sleutel), window.Trekkerroute.isDag(p.lat, p.lon, Date.now()));
    document.documentElement.classList.toggle('nacht', ja);
    var om = NACHT !== null && NACHT !== ja; NACHT = ja; if (om) laagWissel();   // de lagen hebben hun eigen nachtkleuren
    $('meta[name="theme-color"]').setAttribute('content', ja ? '#0F171D' : '#0B3D5C');
  }
  nachtZet(); setInterval(nachtZet, 60000);
  document.addEventListener('visibilitychange', nachtZet);
  // 678/598: de kaartlagen. Het bestand halen we pas op als er een laag aan staat (of bij "Wat is hier?"); het hoort bij de app zelf, dus je plek gaat nergens heen.
  var LA = window.LRLagen, LAAG = { klaar: null, kaarten: [] };
  function laagData() { return LAAG.klaar ? Promise.resolve(LAAG.klaar) : haal('lagen.json').then(function (d) { LAAG.klaar = LA.open(d); return LAAG.klaar; }); }
  // De wandelroutes staan in een eigen bestand (OpenStreetMap, ODbL): dat komt er pas bij als je ze wilt zien.
  function netLaag(naam, bestand) { return laagData().then(function (d) { return d[naam] ? d : haal(bestand).then(function (w) { d[naam] = LA.wandelOpen(w); return d; }); }); }
  function wandelData() { return netLaag('wandel', 'wandelroutes.json'); }
  function fietsData() { return netLaag('fiets', 'fietsroutes.json'); }   // 678/608
  // 678/634: de laag "Verhalen": elke plek waar je een verhaal kunt horen, uit de lijst van de app zelf. Elke keer opnieuw: een onderwerp
  // dat je uitzet verdwijnt ook van de kaart.
  function verhaalLaag() {
    return Promise.all([laad(), maatLaad(), streekLaad()]).then(function (x) {
      return LA.verhalenOpen(plekkenLijst(x).filter(function (s) { return !s.plaats && hoorbaar(s); }).map(function (s) { return { lat: s.lat, lon: s.lon, naam: naamVan(s) }; }));
    });
  }
  function laagAan() { return { fiets: instel('laagFiets') === 'aan', wandel: instel('laagWandel') === 'aan', natuur: instel('laagNatuur') === 'aan', water: instel('laagWater') === 'aan', monumenten: instel('laagMonument') === 'aan', verhalen: instel('laagVerhalen') === 'aan' }; }
  function laagOp(k) {
    var L = window.L;
    k.createPane('lagen'); k.getPane('lagen').style.zIndex = 350; k.getPane('lagen').style.pointerEvents = 'none';   // boven de kaart, onder je route
    var rij = { k: k, laag: null }; LAAG.kaarten.push(rij);
    k.on('click', function (e) { monumentTik(k, e.originalEvent); });
    k.on('unload', function () { LAAG.kaarten = LAAG.kaarten.filter(function (x) { return x !== rij; }); });
    laagZet(rij, L);
  }
  // 678/627: tik op een ruitje en je ziet welk monument het is. Het raakvlak is 44 punten, veel ruimer dan het ruitje zelf. Waar een monument op het scherm
  // staat vragen we aan de browser (een leeg blokje op die plek): de kaart van een rit draait mee en ligt schuin, en dan klopt gewoon omrekenen niet.
  var MON_PX = 26, MON_MS = window.__lrMonMs || 8000, monVak = null;
  function kaartNaamWeg() { if (monVak) monVak.remove(); monVak = null; }
  // De naam staat recht op het scherm, dus niet in de kaart die meedraait.
  function kaartNaam(vak, naam, regel) {
    kaartNaamWeg();
    var p = el('p', null, { class: 'monNaam', role: 'status' });
    if (naam) p.appendChild(el('b', naam, { 'data-eigen': '', lang: 'nl' }));
    p.appendChild(el('span', regel));
    vak.appendChild(p); monVak = p;
    setTimeout(function () { if (monVak === p) kaartNaamWeg(); }, MON_MS);
  }
  function monumentTik(k, ev) {
    kaartNaamWeg();
    var aan = laagAan(), mon = aan.monumenten && k.getZoom() >= LA.VANAF.monumenten, verh = aan.verhalen && k.getZoom() >= LA.VANAF.verhalen;   // 678/634: ook de laag Verhalen
    if (!ev || !LAAG.klaar || !(mon || verh)) return;
    var L = window.L, b = k.getBounds(), stip = L.DomUtil.create('i', 'monProef', k.getPane('lagen')), beste = null;
    var kijk = function (lijst) { lijst.forEach(function (m) {
      L.DomUtil.setPosition(stip, k.latLngToLayerPoint([m.lat, m.lon]));
      var r = stip.getBoundingClientRect(), d = Math.sqrt(Math.pow(r.left - ev.clientX, 2) + Math.pow(r.top - ev.clientY, 2));
      if (d <= MON_PX && (!beste || d < beste.d)) beste = { d: d, m: m };
    }); };
    if (mon) kijk(LA.monumentenIn(LAAG.klaar, b.getWest(), b.getSouth(), b.getEast(), b.getNorth()));
    if (verh) kijk(LA.verhalenIn(LAAG.klaar, b.getWest(), b.getSouth(), b.getEast(), b.getNorth()));
    stip.remove(); if (!beste) return;
    var x = beste.m;
    kaartNaam(k.getContainer().id === 'kaartBinnen' ? $('#kaart') : k.getContainer(), x.naam,
      x.verhaal ? 'Een plek met een verhaal' : x.naam ? 'Rijksmonument' : 'Een rijksmonument zonder naam. Het nummer is ' + x.nummer + '.');
  }
  function laagZet(rij, L) {
    var aan = laagAan(), iets = aan.natuur || aan.water || aan.monumenten || aan.wandel || aan.fiets || aan.verhalen;
    if (rij.laag) { rij.laag.remove(); rij.laag = null; }
    $('#laagBron').textContent = aan.monumenten ? ' · RCE' : '';
    if (!iets) return;
    // lukt een van de bestanden niet, dan tekenen we de andere lagen gewoon
    Promise.all([aan.wandel ? wandelData().catch(laagData) : laagData(), aan.fiets ? fietsData().catch(laagData) : null, aan.verhalen ? verhaalLaag().catch(function () { return null; }) : null]).then(function (l) { if (l[2]) l[0].verhalen = l[2]; return l[0]; }).then(function (d) {
      if (LAAG.kaarten.indexOf(rij) < 0 || rij.laag) return;
      var Tegels = L.GridLayer.extend({ createTile: function (c) {
        var e = document.createElement('canvas'), m = Math.min(2, window.devicePixelRatio || 1), g; e.width = e.height = 256 * m; g = e.getContext('2d'); g.scale(m, m);
        e.setAttribute('data-n', LA.teken(g, d, c.z, c.x, c.y, laagAan(), document.documentElement.classList.contains('nacht'))); return e;
      } });
      rij.laag = new Tegels({ pane: 'lagen', maxZoom: 19 }); rij.laag.addTo(rij.k);
    }, function () { /* zonder bestand is er gewoon geen laag */ });
  }
  function laagWissel() { LAAG.kaarten.slice().forEach(function (r) { laagZet(r, window.L); }); }
  function nachtKies(w) { bewaar(I.een('nacht').sleutel, I.schoon('nacht', w)); nachtZet(); instelToon(); }
  function instelToon() {
    opSchermToon(); $('#klokKeuze').hidden = !KL.kan(voertuigNu); klokZet();
    I.LIJST.filter(function (x) { return !!$('[data-instel="' + x.id + '"]'); }).forEach(function (x) {
      var b = $('[data-instel="' + x.id + '"]'), aan = instel(x.id) === 'aan';
      b.setAttribute('aria-checked', aan ? 'true' : 'false'); b.querySelector('b').textContent = aan ? '✓ Aan' : '✕ Uit';
    });
    var zonder = instel('afslagen') === 'uit';
    $('[data-instel="piep"]').disabled = zonder;   // zonder gesproken afslag is er ook geen piepje ervoor
    Array.prototype.forEach.call(document.querySelectorAll('[data-tempo]'), function (b) {
      var ja = b.getAttribute('data-tempo') === instel('tempo');
      b.setAttribute('aria-pressed', ja ? 'true' : 'false');
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-nacht]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-nacht') === instel('nacht') ? 'true' : 'false'); });
    stemmenToon(); luisterToon(); schermToon(); camToon(); kaartKnoppen(); padStand(); volToon(); standToon(); dichtbijToon(); klaarzetToon(); plekWisToon(); haak('instel');
  }
  function stemSleutel(taal) { return I.STEM_SLEUTEL + (taal === 'nl' ? '' : '_' + taal); }   // per taal een eigen keuze
  function stemmenToon() {
    var alle = alleStemmen(), lijst = I.stemmen(alle, TL.taal()), uri = lees(stemSleutel(TL.taal())), nu = I.kiesStem(alle, TL.taal(), uri), vak = $('#instelStemmen');
    var knop = function (naam, u, ja) { return el('button', (ja ? '✓ ' : '') + naam, { type: 'button', 'data-stem': u, 'aria-pressed': ja ? 'true' : 'false' }); };
    vak.replaceChildren.apply(vak, [knop('De telefoon kiest', '', !nu)].concat(lijst.map(function (v, i) { return knop(I.stemNaam(v, i + 1), v.voiceURI, nu === v); })));
    $('#instelStemZin').textContent = !window.speechSynthesis ? 'Deze telefoon kan niet voorlezen.'
      : !lijst.length ? 'Ik vind geen Nederlandse stem op dit toestel. Je kunt er een toevoegen in de instellingen van je telefoon, bij Tekst naar spraak.'
      : uri && !nu ? 'De stem die je koos is er niet meer. De telefoon kiest nu.'
      : TL.taal() === 'nl' && !uri && vasteStem() ? 'De vaste stem leest de verhalen. Namen en afslagen leest je telefoon. Kies je zelf een stem, dan leest die alles.' : '';
  }
  // Open Instellingen vanaf het startscherm, het trekkerscherm of een rit; Terug brengt je naar waar je was.
  function vasteStem() { return !!(data && data.stem && (data.stem.stemmen || []).length); }
  function eigenStem() { return !!I.kiesStem(alleStemmen(), 'nl', lees(stemSleutel('nl'))); }   // 678/588: wie zelf een stem koos, hoort die ook bij de verhalen
  // Een iPhone laat geluid alleen toe na een tik. Bij Start speelt daarom een stukje stilte in dezelfde speler; daarna mag die speler
  // ook onderweg een verhaal afspelen, zonder nieuwe tik.
  var STILTE = 'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YaAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA';
  function spelerKlaar() {
    if (STEM.audio || !window.Audio || !vasteStem()) return;
    try { var a = STEM.audio = new Audio(); a.src = STILTE; var p = a.play(); if (p && p.catch) p.catch(function () { /* dan leest de telefoon voor */ }); } catch (e) { STEM.audio = null; }
  }
  function instelOpen() {
    INST.terug = SCHERMEN.filter(function (q) { return q !== '#instel' && !$(q).hidden; })[0] || '#start';
    if (INST.terug === '#rit' && !$('#ritMeer').hidden) meerWissel();
    $(INST.terug).hidden = true; $('#instel').hidden = false; window.scrollTo(0, 0);
    instelToon();
    if (!data) laad().then(stemmenToon, function () { /* dan zonder de zin over de vaste stem */ });
  }
  function instelTerug() {
    $('#instel').hidden = true; $(INST.terug || '#start').hidden = false; window.scrollTo(0, 0);
    if (INST.terug === '#rit' && RIT && RIT.kaart) { RIT.kaart.invalidateSize(false); kaartStand(); }
  }
  function instelWissel(id) {
    if (id === 'vooraf') { voorafWissel(); return; }
    var uit = instel(id) === 'aan';
    bewaar(I.een(id).sleutel, uit ? 'uit' : 'aan');
    // wat nu klinkt en uit gaat stopt meteen
    if (uit && id === 'verhalen' && STEM.verhaal) { onthoudStem(); helemaalStil(); }
    if (!uit && id === 'verhalen') stemWeer();
    if (uit && id === 'afslagen' && afslagKlinkt()) helemaalStil();
    if (/^laag/.test(id)) laagWissel();
    if (id === 'spoor') spoorToon();
    instelToon();
  }
  // 678/629: zet je het voorlezen (of het geluid) midden in een verhaal uit en kort daarna weer aan, dan gaat het verder waar het was.
  var STEM_WEER_MS = 180000;
  function onthoudStem() { var p = RIT && verhaalPunt(); RIT && (RIT.stemPunt = p && !p.naam && p.sleutel ? { p: p, t: Date.now(), stop: RIT.stop } : null); }
  function stemWeer() {
    var x = RIT && RIT.stemPunt; if (!x || !magKlinken('verhaal')) return;
    RIT.stemPunt = null;
    if (Date.now() - x.t < STEM_WEER_MS && RIT.stop === x.stop && !$('#ritStop').hidden && !klinkt()) verder(x.p, 0);
  }
  function tempoKies(t) { bewaar(I.een('tempo').sleutel, I.schoon('tempo', t)); instelToon(); }
  function stemKies(uri) { bewaar(stemSleutel(TL.taal()), uri); stemmenToon(); proefzin(); }
  if (window.speechSynthesis && window.speechSynthesis.addEventListener) window.speechSynthesis.addEventListener('voiceschanged', function () { if (!$('#instel').hidden) stemmenToon(); });
  function draaitNu() { return O.draait(voertuigNu, lees(DRAAIT_SLEUTEL)); }
  // Waarmee je de kaart zelf beweegt (Leaflet). De naam van het dubbel tikken staat hier in twee stukken: de poort van de bouw
  // leest dat woord aan elkaar als de naam van een advertentienetwerk.
  var KAART_HANDEN = ['dragging', 'touchZoom', 'double' + 'ClickZoom', 'scrollWheelZoom', 'boxZoom', 'keyboard'];
  function zetSchakel(knop, aan) {
    var k = $('.schakel[data-knop="' + knop + '"]');
    k.setAttribute('aria-checked', aan ? 'true' : 'false');
    k.querySelector('b').textContent = aan ? '✓ Aan' : '✕ Uit';   // een teken EN een woord, nooit alleen kleur
  }
  // De kaart terug naar gewoon: het noorden boven, zo groot als het vak.
  // 678/690: past de naamsvermelding niet op een regel (grote letters), dan staat hij in een eigen strook onder de kaart. `laag` = zo weinig kaart over dat de
  // knoppen naast elkaar gaan in plaats van onder elkaar.
  function bronPlek() {
    var vak = $('#kaart'), p = $('#kaartBron'), h = p.offsetHeight; if (!h) return;
    var onder = h > 34, voor = vak.classList.contains('bronOnder') ? parseFloat(vak.style.getPropertyValue('--bron')) : 0;
    vak.classList.toggle('bronOnder', onder); vak.style.setProperty('--bron', h + 'px');
    vak.classList.toggle('laag', onder && vak.clientHeight - h < 190);
    if (RIT && RIT.kaart && voor !== (onder ? h : 0)) { kaartRecht(); RIT.kaart.invalidateSize(false); kaartStand(); }
  }
  if (window.ResizeObserver) { var bronOog = new ResizeObserver(function () { requestAnimationFrame(bronPlek); }); bronOog.observe($('#kaartBron')); bronOog.observe($('#kaart')); }
  function kaartRecht() {
    var b = $('#kaartBinnen');
    b.classList.remove('draait');
    b.style.cssText = '';
    if (RIT) RIT.gedraaid = false;
  }
  // Draait de kaart nu? Alleen als de rit loopt, de kaart je volgt, het aan staat en we weten welke kant je op gaat.
  // 678/594: schuin alleen op een kaart die meedraait, en niet te voet (dan sta je stil en kijk je om je heen)
  function schuinNu() { return voertuigNu !== 'lopen' && voertuigNu !== 'boot' && voertuigNu !== 'ov' && instel('schuin') === 'aan'; }
  function kaartStand() {
    if (!RIT || !RIT.kaart) return;
    var moet = !!(RIT.loopt && RIT.ik && RIT.volg && draaitNu() && RIT.koers && typeof RIT.koers.koers === 'number');
    var b = $('#kaartBinnen'), k = RIT.kaart, vak = $('#kaart');
    if (moet && !vak.clientHeight) return;   // de kaart staat achter een ander scherm: zonder maat komt hij straks scheef terug. Bij terugkomst rekenen we opnieuw
    if (moet) {
      var m = O.vakMaat(vak.clientWidth, vak.clientHeight - (vak.classList.contains('bronOnder') ? parseFloat(vak.style.getPropertyValue('--bron')) : 0), schuinNu()), anders = !RIT.gedraaid || RIT.vakZijde !== m.zijde || RIT.vakBoven !== m.boven || RIT.vakLinks !== m.links;   // 678/767: ook als alleen de hoogte van het vak verandert, anders zakt jouw pijl uit het midden
      RIT.hoek = O.draaiNaar(RIT.gedraaid ? RIT.hoek : RIT.koers.koers, RIT.koers.koers);
      if (anders) {
        b.style.width = m.zijde + 'px'; b.style.height = m.zijde + 'px'; b.style.left = m.links + 'px'; b.style.top = m.boven + 'px';
        RIT.vakZijde = m.zijde; RIT.vakBoven = m.boven; RIT.vakLinks = m.links;
        // een gedraaide kaart kun je niet slepen (je vinger en de kaart gaan dan een andere kant op): hij volgt je
        KAART_HANDEN.forEach(function (n) { if (k[n]) k[n].disable(); });
        k.invalidateSize(false);
        if (RIT.plek) k.setView([RIT.plek.lat, RIT.plek.lon], k.getZoom(), { animate: false });
      }
      b.style.transform = (schuinNu() ? 'perspective(' + Math.round(O.KIJK * vak.clientHeight) + 'px) rotateX(' + O.KANTEL + 'deg) ' : '') + 'rotate(' + (-RIT.hoek).toFixed(1) + 'deg)';
      if (RIT.gedraaid) b.classList.add('draait');   // de eerste keer zonder overgang, daarna draait hij rustig mee
      RIT.gedraaid = true;
    } else if (RIT.gedraaid) {
      kaartRecht();
      KAART_HANDEN.forEach(function (n) { if (k[n]) k[n].enable(); });
      k.invalidateSize(false);
      if (RIT.plek && RIT.volg) k.setView([RIT.plek.lat, RIT.plek.lon], k.getZoom(), { animate: false });
    }
    kaartKnoppen();
  }
  // De knoppen op de kaart: het kompas (wijst naar het noorden; een tik zet draaien aan of uit) en "Volg mij".
  var KOMPAS = '<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true"><path d="M24 5l8 19H16z" fill="#B00020"/><path d="M24 43l-8-19h16z" fill="#fff" stroke="var(--blauw)" stroke-width="2"/><text x="24" y="21" text-anchor="middle" font-size="11" font-weight="700" fill="#fff" font-family="sans-serif">N</text></svg>';
  function kaartKnoppen() {
    var loopt = !!(RIT && RIT.loopt), kompas = $('#kompas');
    kompas.hidden = !loopt;
    if (loopt) {
      if (!kompas.firstChild) kompas.innerHTML = KOMPAS;
      kompas.firstChild.style.transform = 'rotate(' + (RIT.gedraaid ? -RIT.hoek : 0).toFixed(1) + 'deg)';
      kompas.setAttribute('aria-label', draaitNu() ? 'Kaart draait mee. Tik voor noorden boven.' : 'Noorden boven. Tik om de kaart mee te laten draaien.');
      kompas.setAttribute('aria-pressed', draaitNu() ? 'true' : 'false');
    }
    $('#volgKnop').hidden = !(loopt && RIT.ik && RIT.volg === false);
    zetSchakel('kaartDraait', draaitNu());
  }
  // Het pijltje bij je stip: de kant die je op gaat. Op een kaart die meedraait wijst het dus omhoog.
  function ikPijl() {
    if (!RIT || !RIT.kaart || !window.L || !RIT.plek) return;
    var weet = RIT.koers && typeof RIT.koers.koers === 'number';
    if (!weet) return;
    if (!RIT.ikPijl) {
      RIT.ikPijl = window.L.marker([RIT.plek.lat, RIT.plek.lon], { interactive: false, keyboard: false, zIndexOffset: 500,
        icon: window.L.divIcon({ className: 'ikPijl', iconSize: [44, 44], iconAnchor: [22, 22], html: '<svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><path d="M22 1l9 12H13z" fill="#1A73E8" stroke="#fff" stroke-width="2" stroke-linejoin="round"/></svg>' }) }).addTo(RIT.kaart);
    } else RIT.ikPijl.setLatLng([RIT.plek.lat, RIT.plek.lon]);
    var el = RIT.ikPijl.getElement && RIT.ikPijl.getElement();
    if (el && el.firstChild) el.firstChild.style.transform = 'rotate(' + RIT.koers.koers.toFixed(1) + 'deg)';
  }
  function volgWeer() {
    if (!RIT || !RIT.kaart) return;
    RIT.volg = true;
    if (RIT.plek) RIT.kaart.setView([RIT.plek.lat, RIT.plek.lon], Math.max(RIT.kaart.getZoom(), O.zoom(voertuigNu, instel('dichtbij')) - 1), { animate: false });
    kaartStand();
  }
  function draaitWissel() {
    bewaar(DRAAIT_SLEUTEL, draaitNu() ? 'uit' : 'aan');
    if (RIT && RIT.loopt && draaitNu()) RIT.volg = true;   // een kaart die meedraait volgt je
    kaartStand(); kaartKnoppen();
    if (RIT && RIT.plek && RIT.volg && RIT.kaart) RIT.kaart.panTo([RIT.plek.lat, RIT.plek.lon], { animate: false });
  }
  // 678/600: hoeveel verhalen van deze rit je al hoorde. Alleen als er iets te horen valt; bij de trekker en de scooter dus niet.
  // 678/603: volledig scherm, alleen als dit toestel het kan, en alleen na een tik.
  function volToon() { var k = $('#volKnop'), d = document; k.hidden = !(d.fullscreenEnabled && d.documentElement.requestFullscreen); k.textContent = d.fullscreenElement ? 'Gewoon scherm' : 'Volledig scherm'; }
  function volScherm() {
    var d = document, w = null;
    try { w = d.fullscreenElement ? d.exitFullscreen() : d.documentElement.requestFullscreen(); } catch (e) { /* dan niet */ }
    if (w && w.catch) w.catch(function () { /* de telefoon wil niet: het scherm blijft zoals het was */ });
  }
  document.addEventListener('fullscreenchange', volToon);
  // 678/609: de telefoon staand of liggend vastzetten. Dat mag een browser alleen op volledig scherm en na een tik; wil de telefoon niet, dan zeggen we dat.
  var STAND = { zin: '' }, STAND_NIET = 'Dat laat deze telefoon niet toe. Zet het vast met de knop van de telefoon zelf.';
  function standZet() {
    var w = instel('stand'), o = window.screen && window.screen.orientation, d = document, r;
    var mis = function () { STAND.zin = STAND_NIET; standToon(); };
    STAND.zin = '';
    if (w === 'vanzelf') { try { if (o && o.unlock) o.unlock(); } catch (e) { /* stond al los */ } standToon(); return; }
    if (!o || !o.lock || !d.documentElement.requestFullscreen) { mis(); return; }
    try {
      r = d.fullscreenElement ? Promise.resolve() : d.documentElement.requestFullscreen();
      Promise.resolve(r).then(function () { return o.lock(w === 'staand' ? 'portrait' : 'landscape'); }).then(standToon, mis);
    } catch (e) { mis(); }
  }
  function standToon() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-stand]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-stand') === instel('stand') ? 'true' : 'false'); });
    $('#standZin').textContent = STAND.zin; $('#standZin').hidden = !STAND.zin;
  }
  function standKies(w) { bewaar(I.een('stand').sleutel, I.schoon('stand', w)); standZet(); }
  function dichtbijToon() { Array.prototype.forEach.call(document.querySelectorAll('[data-dichtbij]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-dichtbij') === instel('dichtbij') ? 'true' : 'false'); }); }
  function dichtbijKies(w) {
    bewaar(I.een('dichtbij').sleutel, I.schoon('dichtbij', w)); dichtbijToon();
    if (RIT && RIT.loopt && RIT.kaart && RIT.plek) { RIT.handZoom = false; RIT.volger = null; RIT.zelfZoom = true; RIT.kaart.setView([RIT.plek.lat, RIT.plek.lon], O.zoom(voertuigNu, instel('dichtbij')), { animate: false }); RIT.zelfZoom = false; }
  }
  function telToon() {
    var alle = {}, n = 0;
    if (RIT && !RIT.trekker && !RIT.vrij) RIT.stops.forEach(function (s) { (s.verhalen || []).forEach(function (v) { if (magVerhaal(s, v)) alle[sleutelVan(s, v)] = 1; }); });
    var van = Object.keys(alle).length; Object.keys(alle).forEach(function (k) { if (RIT.geteld && RIT.geteld[k]) n++; });
    n = Object.keys((RIT && RIT.geteld) || {}).length;   // 678/629: alles van deze rit, ook van voor een tussenstop of een nieuwe route; geen "van", want per plek klinken er hoogstens twee
    $('#ritGeteld').textContent = !(van || n) ? '' : n ? 'Gehoord: ' + K.verhalenTekst(n) + '.' : 'Je hoorde nog geen verhaal.'; $('#ritHoorde').hidden = !(van || n); $('#ritHoorde').open = false;
    // 678/627: een tik op die regel laat zien welke het waren, ook terwijl er een klinkt. Twee verhalen van een plek staan er een keer.
    var l = []; ((RIT && RIT.hoorde) || []).forEach(function (x) { var y = l.filter(function (q) { return q.naam === schermNaam(x.s); })[0]; if (y) { y.n++; y.k.push(x.k); } else l.push({ naam: schermNaam(x.s), n: 1, k: [x.k] }); });
    $('#hoordeLijst').replaceChildren.apply($('#hoordeLijst'), l.length ? l.map(function (y) { var li = el('li'); li.appendChild(el('span', y.naam, { 'data-eigen': '' })); if (y.n > 1) li.appendChild(el('span', K.verhalenTekst(y.n), { class: 'klein' })); li.setAttribute('data-ks', y.k.join(' ')); return li; }) : [el('li', 'Nog geen verhaal gehoord.', { class: 'leeg' })]);
    hoorKnoppen();
  }
  // 678/635: bij een verhaal dat je al hoorde kun je de vraag alsnog openen, alleen als je niet rijdt (SP.magVraag).
  function hoorKnoppen() {
    var r = RIT; if (!r) return;
    vragenLaad().then(function () {
      if (RIT !== r) return;
      var iets = false;
      $('#hoordeLijst').querySelectorAll('li[data-ks]').forEach(function (li) {
        var k = li.getAttribute('data-ks').split(' ').filter(function (q) { return VRAGEN[q] && !(r.sp && r.sp.stand[q]); })[0], b = li.querySelector('button');
        if (!k) { if (b) b.remove(); return; }
        if (!b) { b = el('button', 'Vraag', { class: 'download' }); li.appendChild(b); }
        b.setAttribute('data-hoorvraag', k); iets = true;
      });
      if (iets && !VRAAG.klok) VRAAG.klok = setInterval(vraagTik, 1000);
      hoorStand();
    }, function () { /* zonder de vragen is het gewoon een lijst */ });
  }
  function hoorStand() {   // rijdt u, dan staan de knoppen weg en staat er waarom
    var l = $('#hoordeLijst').querySelectorAll('[data-hoorvraag]'), mag = !!RIT && SP.magVraag(rijdtAls(), RIT.hier && RIT.hier.snelheid) && !bezigMetVerhaal() && $('#vraagVak').hidden;
    l.forEach(function (b) { b.hidden = !mag; });
    $('#hoorStil').hidden = !l.length || mag || !RIT || SP.magVraag(rijdtAls(), RIT.hier && RIT.hier.snelheid);
  }
  function hoorVraag(k) {
    if (!RIT || !VRAGEN || !VRAGEN[k] || bezigMetVerhaal() || !SP.magVraag(rijdtAls(), RIT.hier && RIT.hier.snelheid)) { hoorStand(); return; }
    RIT.sp = RIT.sp || SP.begin(TL.taal(), 0, RIT.naam); RIT.spBij = RIT.spBij || {};   // zonder de schakelaar: een losse vraag, zonder woord
    RIT.spBij[k] = (RIT.namenVan && RIT.namenVan[k]) || ''; SP.gehoord(RIT.sp, k);
    vraagToon(k);
  }
  function meerWissel() {
    var open = $('#ritMeer').hidden;
    telToon(); klokToon(); VORIG.open = false; vorigToon(); zegToon(open);
    $('#ritMeer').hidden = !open;
    padDichtdoen(); $('[data-knop="pad"]').hidden = !(RIT && RIT.loopt);   // 678/621: je kunt altijd een plek bewaren
    $('[data-knop="ritMeer"]').setAttribute('aria-expanded', open ? 'true' : 'false');
    $('[data-knop="ritMeer"]').textContent = open ? 'Minder' : 'Meer';
  }
  // Het scherm aanhouden. Zonder scherm stopt een browser met je plek volgen en met praten, dus dit staat standaard aan.
  // Lukt het niet (een oude browser, of de telefoon spaart stroom), dan zeggen we dat eerlijk.
  var SCHERM = { slot: null, stand: 'uit' };
  function schermWil() { return lees(SCHERM_SLEUTEL) !== 'uit'; }
  function schermToon() {
    var loopt = !!(RIT && RIT.loopt);
    $('#ritScherm').hidden = !loopt;
    $('#ritScherm').textContent = loopt ? O.SCHERM_ZIN[SCHERM.stand] : '';
    // blijft het scherm niet aan, dan staat dat er even groot bij; daarna alleen nog achter Meer
    $('#meerScherm').textContent = $('#ritScherm').textContent;
    if (loopt && SCHERM.stand === 'kan-niet' && !SCHERM.gezegd) {
      SCHERM.gezegd = true; $('#ritScherm').classList.add('vers');
      setTimeout(function () { $('#ritScherm').classList.remove('vers'); }, SCHERM_VERS_MS);
    }
    zetSchakel('schermAan', schermWil());
    $('#zakLet').hidden = SCHERM.stand === 'aan';
  }
  var SCHERM_VERS_MS = window.__lrSchermVersMs || 10000;
  // 678/573: een rit stopt nooit door een tik ernaast. Stoppen staat achter Meer en vraagt het eerst; ook de terugknop van de
  // telefoon komt bij die vraag uit in plaats van je uit de rit te gooien.
  function stopVraag() { if (!RIT || !RIT.loopt) return; if (!$('#ritMeer').hidden) meerWissel(); $('#stopVraag').hidden = false; $('[data-knop="ritDoor"]').focus(); }
  function ritDoor() { $('#stopVraag').hidden = true; }
  var TERUG = { vast: false };
  function terugVast() { if (TERUG.vast) return; try { history.pushState({ rit: 1 }, ''); TERUG.vast = true; } catch (e) { /* dan zonder */ } }
  window.addEventListener('popstate', function () {
    TERUG.vast = false;
    if (location.hash.length > 1) return;   // een gedeelde link die binnenkomt is geen terugknop; hashchange pakt hem op
    if (VEER.loopt) { terugVast(); if (!$('#instel').hidden) { instelTerug(); return; } $('#veerVraag').hidden = !$('#veerVraag').hidden; return; }
    if (!RIT || !RIT.loopt) { terugScherm(); return; }
    terugVast();
    if (!$('#vel').hidden) { terug(); return; }
    if (!$('#tussen').hidden) { tussenDicht(); return; }
    if (!$('#anders').hidden) { andersDicht(); return; }
    if (!$('#soorten').hidden) { soortenTerug(); return; }
    if (!$('#camera').hidden) { camTerug(); return; }
    if (!$('#instel').hidden) { instelTerug(); return; }
    if (!$('#ritMeer').hidden) { meerWissel(); return; }
    if ($('#stopVraag').hidden) stopVraag(); else ritDoor();
  });
  // 678/586: ook buiten een rit gaat de terugknop van de telefoon een scherm terug, en pas vanaf het startscherm de app uit. Hij doet
  // precies wat de knop Terug op dat scherm doet.
  function terugScherm() {
    var t = Array.prototype.filter.call(document.querySelectorAll('button.terug'), function (b) { return b.offsetParent; })[0];
    if (t) t.click();
    else if (!$('#kies').hidden && TERUG.oud) toonVoertuig(TERUG.oud);
    else { history.back(); return; }
    terugHou();
  }
  function terugHou() { if ($('#start').hidden && ($('#kies').hidden || TERUG.oud)) terugVast(); }
  if (window.MutationObserver) new window.MutationObserver(terugHou).observe($('#start'), { attributes: true, attributeFilter: ['hidden'] });
  // Meelezen: onderweg staat van een plek alleen de naam; de tekst komt na een tik (of vanzelf als het geluid uit staat).
  function leesZet(open) {
    // 678/590: een foto maken kan alleen als je stilstaat of loopt, nooit in de auto of op de trekker
    var s = RIT && RIT.hier ? RIT.hier.snelheid : null;
    $('#ritFoto').hidden = !open || !RIT || !RIT.stop || ['lopen', 'fiets', 'boot'].indexOf(voertuigNu) < 0 || (typeof s === 'number' && s > 2); $('#ritFotoZin').textContent = '';
    $('#ritStop').classList.toggle('open', open);
    paginaKnop(); if (!$('#foutKlaar').hidden) foutZinToon();
    var b = $('[data-knop="ritLees"]');
    b.setAttribute('aria-expanded', open ? 'true' : 'false'); b.textContent = open ? 'Dicht' : 'Lees mee';
  }
  // 678/624: "Meer over ...": naar de pagina van de plaats waar dit verhaal bij hoort (of de dichtstbijzijnde, hoogstens drie kilometer ver). Alleen als je
  // stilstaat of loopt; rijd je weer, dan komt de kaart vanzelf terug. De rit loopt ondertussen door.
  var PAG_WEG_MS = 3, PAG_VER_M = 3000;
  function traag() { var s = RIT && RIT.hier ? RIT.hier.snelheid : null; return !(typeof s === 'number' && s > 2); }
  function paginaVan(s) {
    var l = (data && data.plaatsen) || [], id = 'plaats-';
    var p = l.filter(function (q) { return s.id === id + q.slug || (q.stops || []).indexOf(s.vanStop || s.id) >= 0; })[0] || null;
    if (!p && !s.eigen) { var b = K.dichtstbij(s, l); if (b && b.meter <= PAG_VER_M) p = b.plaats; }
    return p;
  }
  function paginaKnop() {   // op een breed scherm staat de tekst altijd open
    var open = $('#ritStop').classList.contains('open') || (window.innerWidth >= 1000 && window.innerHeight >= 561);
    var b = $('[data-knop="ritPagina"]'), p = open && RIT && RIT.stop && traag() ? paginaVan(RIT.stop) : null;
    b.hidden = !p; if (p) b.textContent = 'Meer over ' + p.naam;
  }
  function ritPagina() {
    var p = RIT && RIT.stop && paginaVan(RIT.stop), v = RIT && RIT.verhaalVan; if (!p) return;
    if (!traag()) { paginaKnop(); return; }
    var k = v && sleutelVan(RIT.stop, v);
    toonPagina('d', p.slug).then(function () {
      var a = k && Array.prototype.filter.call(document.querySelectorAll('#velInhoud [data-verhaal]'), function (e) { return e.getAttribute('data-verhaal') === k; })[0];
      if (a) a.scrollIntoView({ block: 'start' });
    });
  }
  function ritWeer() {
    $('#vel').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
    if (RIT && RIT.kaart) { RIT.kaart.invalidateSize(false); kaartStand(); }
  }
  function leesDicht() { leesZet(false); }
  function leesWissel() { leesZet(!$('#ritStop').classList.contains('open')); }
  function schermLos() {
    var s = SCHERM.slot;
    SCHERM.slot = null;
    if (s) { try { s.release(); } catch (e) { /* al los */ } }
  }
  // 678/627: ook zolang er een QR-code op het scherm staat: de ander moet hem kunnen scannen. Gaat dat scherm dicht, dan gaat het slot er weer af.
  function qrOpen() { return !$('#deel').hidden && !$('#deelQr').hidden; }
  function schermMag() { return !!(RIT && RIT.loopt) || VEER.loopt || qrOpen(); }
  if (window.MutationObserver) new window.MutationObserver(function () { if (qrOpen()) schermVraag(); else if (!schermMag() || !schermWil()) schermLos(); }).observe($('#deel'), { attributes: true, attributeFilter: ['hidden'] });
  function schermVraag() {
    if (!schermMag()) return;
    if (!schermWil() && !qrOpen()) { schermLos(); SCHERM.stand = 'uit'; schermToon(); return; }
    if (!navigator.wakeLock || !navigator.wakeLock.request) { SCHERM.stand = 'kan-niet'; schermToon(); return; }
    if (SCHERM.slot || SCHERM.bezig) return;
    SCHERM.bezig = true;
    navigator.wakeLock.request('screen').then(function (s) {
      SCHERM.bezig = false;
      if (!schermMag() || (!schermWil() && !qrOpen())) { try { s.release(); } catch (e) { /* al los */ } return; }
      SCHERM.slot = s; SCHERM.stand = 'aan'; schermToon();
      // de telefoon laat het slot zelf los als de pagina uit beeld gaat; komt hij terug, dan vragen we het opnieuw
      if (s.addEventListener) s.addEventListener('release', function () { if (SCHERM.slot === s) SCHERM.slot = null; });
    }, function () { SCHERM.bezig = false; SCHERM.stand = 'kan-niet'; schermToon(); });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') schermVraag(); });
  function schermWissel() { bewaar(SCHERM_SLEUTEL, schermWil() ? 'uit' : 'aan'); if (RIT && RIT.loopt) schermVraag(); else schermToon(); }
  function onderwegStart() {
    spelerKlaar();
    INST.stil = false;
    RIT.loopt = true; RIT.begon = RIT.begon || Date.now(); klokZet(); RIT.bewaardT = 0; $('#ritOphalen').hidden = true; $('#ritDlZin').hidden = true; $('#ritVooraf').hidden = true; $('#ritLangs').hidden = true; $('#ritStijl').hidden = true; $('[data-knop="anders"]').hidden = true; vragenBegin();
    $('[data-knop="ritMeer"]').hidden = false; $('[data-knop="geluid"]').hidden = false;
    // de uitleg en de lijst met plekken: onderweg achter Meer
    $('#ritMeer').append($('#ritUitleg'), $('#ritPlekken'));
    terugVast(); rijdtToon(); if (instel('stand') !== 'vanzelf') standZet();
    $('[data-knop="tussen"]').hidden = !tussenKan();   // alleen bij een rit die we zelf uitrekenden
    SCHERM.stand = schermWil() ? 'aan' : 'uit';   // tot de telefoon antwoordt
    schermVraag(); schermToon(); kaartKnoppen(); geluidToon();
  }
  function onderwegStop() {
    plekScherp(); stemMisWeg();
    $('#ritStil').hidden = true;   // de volgende rit praat weer: zie onderwegStart
    vragenStop();
    zakDicht(); camUit();
    schermLos(); SCHERM.stand = 'uit';
    kaartRecht();
    $('#ritBoot').hidden = true; $('#ritScherm').hidden = true; $('#ritMeer').hidden = true; $('#stopVraag').hidden = true;
    $('[data-knop="geluid"]').hidden = true; $('[data-knop="ritKlaar"]').hidden = true;
    $('#rit').append($('#ritUitleg'), $('#ritPlekken'));
    if (RIT) RIT.loopt = false;
    rijdtToon(); leesDicht();
    var m = $('[data-knop="ritMeer"]'); m.hidden = true; m.textContent = 'Meer'; m.setAttribute('aria-expanded', 'false');
    $('#kompas').hidden = true; $('#volgKnop').hidden = true;
  }
  // ---- De camera-ogen. Standaard uit en nooit onthouden: de stand staat alleen in het geheugen van deze pagina. Aan kan alleen tijdens een rit, na de
  // vraag of de telefoon in een houder zit. Sta je stil, dan kun je het beeld zien; rijd je, dan gaat de camera UIT: deze app herkent zelf niets in het
  // beeld, dus een camera die dan meeloopt maakt je telefoon alleen warm. De namen komen van de kaart (camera.js). Er wordt van het beeld nooit een
  // plaatje gemaakt en er gaat niets naar buiten.
  var CA = window.LRCamera, CAM = { aan: false, stroom: null, beurt: 0, klok: null, open: 0, alle: null, van: null, praat: null, meld: '', richten: false, geenStand: false, g: null, teken: 0, sensor: null, mute: null, weg: false, proef: null };
  var CAM_TIK_MS = window.__lrCamTikMs || 1000, CAM_MELD_MS = 8000, CAM_SENSOR_MS = window.__lrCamSensorMs || 1500, CAM_MUTE_MS = window.__lrCamMuteMs || 3000;
  var CAM_ZIN = { aan: 'De camera-ogen staan aan.', weg: 'De camera doet het niet, of je gaf geen toestemming. De camera-ogen staan weer uit.', uit: 'De camera-ogen staan weer uit.', rit: 'Dit kan zodra je rit loopt.',
    wacht: 'Ik weet nog niet of je stilstaat. Dan laat ik geen beeld zien.', start: 'De camera gaat aan...',
    viel: 'De camera viel weg. De camera-ogen staan weer uit.', achter: 'De app ging uit beeld. De camera-ogen staan weer uit.',
    geenStand: 'Je telefoon geeft de stand niet door. Kijk zelf of het beeld recht is.', proefRit: 'De proefrit kan niet tijdens een rit.' };
  function camStand() { return CA.stand(RIT && RIT.camSpoor, Date.now()); }
  function camToon() { zetSchakel('camera', CAM.aan); $('[data-knop="camProef"]').hidden = !!(RIT && RIT.loopt); if (CAM.aan || (RIT && RIT.loopt)) $('#camStand').textContent = ''; }
  function camWissel() {
    if (CAM.aan) { camUit(); camMeld(CAM_ZIN.uit); zegRustig(CAM_ZIN.uit); return; }
    if (!RIT || !RIT.loopt) { $('#camStand').textContent = CAM_ZIN.rit; return; }
    SCHERMEN.forEach(function (q) { $(q).hidden = q !== '#camera'; }); window.scrollTo(0, 0);
    $('#camVraag').hidden = false; $('#camKijk').hidden = true; $('#camNietZin').hidden = true; uitlegWeg();
  }
  function camJa() {
    if (!RIT || !RIT.loopt) return;
    CAM.aan = true; CAM.praat = CA.verteller(); camToon(); zegRustig(CAM_ZIN.aan);
    CAM.richten = true; camSensorVraag();
    if (!CAM.klok) CAM.klok = setInterval(camTik, CAM_TIK_MS);
    var zonder = !!RIT.trekker;   // op de trekker en de scooter vertelt de gids geen verhalen: dan zeggen we ook niet dat er een is
    if (!CAM.alle || CAM.van !== zonder) camPlekken(zonder).then(function (l) { CAM.van = zonder; CAM.alle = l; }).catch(function () { /* zonder de lijst zie je alleen het beeld */ });
    camKijk();
  }
  // 678/636: de camera-ogen kennen ook de winkels en eetplekken uit de open kaart. Is die lijst er niet, dan zonder.
  function camPlekken(zonder) {
    return Promise.all([plekkenMetNaam(zonder), soortData().catch(function () { return null; })]).then(function (d) { return CA.metKaart(d[0], d[1]); });
  }
  // Alles met een naam op de kaart: de plekken van de gids en de rijksmonumenten. Voor de camera-ogen en voor "wat is dit".
  function plekkenMetNaam(zonder) {
    return Promise.all([laad(), maatLaad(), streekLaad(), laagData()]).then(function (d) {
      return CA.plekken(plekkenLijst(d).filter(function (s) { return !s.plaats; }).map(function (s) { return { id: s.id, naam: naamVan(s), lat: speldVan(s).lat, lon: speldVan(s).lon, verhaal: !zonder && !!hoorbaar(s) }; }), d[3].monumenten);
    });
  }
  // Het beeld. Alleen na een tik: de browser vraagt dan (de eerste keer) of de camera mag.
  function camKijk() {
    if (!CAM.aan) return;
    if (camStand() === 'rijdt') { camNaarRit(); return; }
    var nr = ++CAM.beurt, m = navigator.mediaDevices;
    naarScherm('#camera'); $('#camVraag').hidden = true; $('#camProef').hidden = true; $('#camKijk').hidden = false; $('#camBorden').textContent = CA.BORDEN;
    CAM.open = Date.now(); if (CAM.richten) camSensorAan(); camTik(); camRichtTeken();
    if (!m || typeof m.getUserMedia !== 'function') { camMis(); return; }
    m.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { max: 15 } }, audio: false }).then(function (s) {
      if (nr !== CAM.beurt || !CAM.aan || $('#camera').hidden) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      CAM.stroom = s;
      s.getTracks().forEach(function (t) {   // de telefoon nam de camera terug (678/636: ook als hij alleen stil valt, bijvoorbeeld door een andere app)
        t.addEventListener('ended', function () { if (CAM.stroom === s) camViel(); });
        t.addEventListener('mute', function () { clearTimeout(CAM.mute); CAM.mute = setTimeout(function () { if (CAM.stroom === s && t.muted) camViel(); }, CAM_MUTE_MS); });
      });
      var v = $('#camVideo'); v.srcObject = s; var p = v.play(); if (p && p.catch) p.catch(function () { /* de tik was te lang geleden: het beeld komt bij de volgende */ });
      camTik();
    }, function (fout) { if (nr !== CAM.beurt) return; if (TOE.geweigerd('camera', fout) && camStand() === 'stil') camNiet(); else camMis(); });
  }
  function camLos() {   // de camera zelf gaat uit; de namen op de kaart mogen doorgaan
    var s = CAM.stroom; CAM.stroom = null; CAM.beurt++; CAM.open = 0; clearTimeout(CAM.mute); camSensorUit();
    if (s) s.getTracks().forEach(function (t) { t.stop(); });
    $('#camVideo').srcObject = null; $('#camBeeld').classList.remove('toon'); $('#camNamen').textContent = '';
  }
  function camUit() {
    CAM.meld = ''; $('#ritCam').hidden = true; CAM.weg = false;
    if (!CAM.aan) return;
    CAM.aan = false; CAM.richten = false; camLos(); clearInterval(CAM.klok); CAM.klok = null; camToon();
    if (!$('#camera').hidden) camNaarRit();
  }
  function camMis() { camUit(); camMeld(CAM_ZIN.weg); zegRustig(CAM_ZIN.uit); }
  function camViel() { camUit(); camMeld(CAM_ZIN.viel); zegRustig(CAM_ZIN.uit); }
  // 678/636, richten: een lijn over het beeld die meedraait met de telefoon. Een iPhone vraagt toestemming voor de sensor, en dat mag alleen
  // meteen na een tik (die op "Ja, zet aan"). Komt er niets, dan is er geen lijn en zegt het scherm dat.
  function camSensorVraag() {
    CAM.geenStand = false; CAM.g = null;
    var M2 = window.DeviceMotionEvent;
    if (!M2) { CAM.geenStand = true; return; }
    try { if (typeof M2.requestPermission === 'function') M2.requestPermission().then(function (a) { if (a !== 'granted') { CAM.geenStand = true; camRichtTeken(); } }, function () { CAM.geenStand = true; camRichtTeken(); }); } catch (e) { CAM.geenStand = true; }
  }
  function camBeweeg(e) {
    var g = e && e.accelerationIncludingGravity; if (!g || typeof g.x !== 'number' || g.x === null) return;
    var v = CAM.g; CAM.g = v ? { x: v.x * 0.6 + g.x * 0.4, y: v.y * 0.6 + g.y * 0.4, z: v.z * 0.6 + g.z * 0.4 } : { x: g.x, y: g.y, z: g.z };
    CAM.geenStand = false;
    if (!CAM.teken) CAM.teken = setTimeout(function () { CAM.teken = 0; camRichtTeken(); }, 120);
  }
  function camSensorAan() {
    if (CAM.sensor) return;
    window.addEventListener('devicemotion', camBeweeg);
    CAM.sensor = setTimeout(function () { if (!CAM.g) { CAM.geenStand = true; camRichtTeken(); } }, CAM_SENSOR_MS);
  }
  function camSensorUit() { window.removeEventListener('devicemotion', camBeweeg); clearTimeout(CAM.sensor); clearTimeout(CAM.teken); CAM.sensor = null; CAM.teken = 0; CAM.g = null; }
  // Wat hoort er op dit scherm: richten (lijn en woord) of kijken (namen, zin en lijst). Beeld en lijn alleen als je zeker stilstaat.
  function camRichtTeken() {
    var r = CAM.richten, beeld = $('#camBeeld').classList.contains('toon');
    $('#camKijk').classList.toggle('richten', r);
    ['#camRegel', '[data-knop="camKlaar"]'].forEach(function (q) { $(q).hidden = r; });
    $('[data-knop="camGoed"]').hidden = !r;
    var u = r && beeld && CAM.g && !CAM.geenStand ? CA.richt(CAM.g, (window.screen && screen.orientation && screen.orientation.angle) || window.orientation || 0) : null;
    $('#camLijn').hidden = !u; $('#camRichtWoord').hidden = !u;
    if (u) {
      var h = $('#camBeeld').clientHeight || 300, op = Math.max(-0.4, Math.min(0.4, -u.kanteling / 50)) * h;
      $('#camLijn').style.transform = 'translateY(' + op.toFixed(0) + 'px) rotate(' + (-u.rol).toFixed(1) + 'deg)';
      $('#camLijn').classList.toggle('recht', u.recht);
      if ($('#camWoord').textContent !== u.woord) { $('#camWoord').textContent = u.woord; $('#camTeken').textContent = u.teken; }
    }
    var zin = !r || !beeld ? '' : CAM.geenStand ? opDit(CAM_ZIN.geenStand) : u ? u.zin : '';
    if ($('#camRichtZin').textContent !== zin) $('#camRichtZin').textContent = zin;
    $('#camRichtZin').hidden = !zin;
  }
  function camGoed() { CAM.richten = false; camSensorUit(); camTik(); camRichtTeken(); }
  // De lijst "In je kijkrichting".
  function camLijstIn(vak, rij) {
    vak.replaceChildren.apply(vak, rij.map(function (r) {
      var li = el('li'); li.appendChild(el('b', r.naam, { 'data-eigen': '' }));
      var s = el('p'); s.appendChild(el('span', r.kant)); s.appendChild(el('span', r.meter + ' meter')); s.appendChild(el('span', r.bron)); li.appendChild(s); return li;
    }));
  }
  // De proefrit: zonder camera, zonder plek. Alleen buiten een rit.
  function camProefStart() {
    if (RIT && RIT.loopt) { $('#camStand').textContent = CAM_ZIN.proefRit; return; }
    camPlekken(false).then(function (alle) {
      if (RIT && RIT.loopt) return;
      var punten = CA.proefPunten(alle); if (!punten.length) return;
      CAM.proef = { alle: alle, punten: punten, n: 0 };
      naarScherm('#camera'); ['#camVraag', '#camKijk'].forEach(function (q) { $(q).hidden = true; }); $('#camProef').hidden = false; camProefToon();
    }, function () { $('#camStand').textContent = 'De plekken zijn nu niet te laden. Probeer het zo nog eens.'; });
  }
  function camProefToon() {
    var p = CAM.proef, q = p.punten[p.n], z = CA.zicht(p.alle, q.spoor, q.koers);
    $('#camProefTel').textContent = 'Plek ' + (p.n + 1) + ' van ' + p.punten.length; $('#camProefNaam').textContent = q.naam;
    $('#camProefRegel').textContent = CA.regel(z); camLijstIn($('#camProefLijst'), CA.lijst(z));
    $('[data-knop="camProefVolgende"]').textContent = p.n + 1 < p.punten.length ? 'Volgende plek' : 'Opnieuw vanaf het begin';
  }
  function camProefVolgende() { if (!CAM.proef) return; CAM.proef.n = (CAM.proef.n + 1) % CAM.proef.punten.length; camProefToon(); window.scrollTo(0, 0); }
  function camProefStop() { CAM.proef = null; $('#camProef').hidden = true; naarScherm('#instel'); }
  // Je zei nee tegen de camera: terug naar de vraag, met hoe je hem aanzet. Rijd je, dan komt er geen scherm: dan is het de zin op de kaart.
  function camNiet() {
    camUit(); naarScherm('#camera'); $('#camVraag').hidden = false; $('#camKijk').hidden = true;
    $('#camNietZin').textContent = opDit('De camera mag niet van je telefoon.'); $('#camNietZin').hidden = false; uitlegAan($('#camNietZin'), 'camera');
  }
  // Een zin op de kaart die vanzelf weer weggaat.
  function camMeld(z) {
    CAM.meld = z; $('#ritCamZin').textContent = z; $('[data-knop="camKijk"]').hidden = true; $('#ritCam').hidden = false;
    setTimeout(function () { if (CAM.meld === z) { CAM.meld = ''; if (!CAM.aan) $('#ritCam').hidden = true; } }, CAM_MELD_MS);
  }
  function camNaarRit() {
    $('#camera').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
    if (RIT && RIT.kaart) { RIT.kaart.invalidateSize(false); kaartStand(); }
  }
  function camTerug() {
    if (CAM.proef) { camProefStop(); return; }
    camLos(); camNaarRit(); if (CAM.aan) camTik();
  }
  // Elke tel: mag er beeld zijn, wat ligt er voor je, en mag dat gezegd worden?
  function camTik() {
    if (!CAM.aan || !RIT) return;
    var nu = Date.now(), st = camStand(), open = CAM.open && !$('#camera').hidden;
    if (open && (st === 'rijdt' || nu - CAM.open > CA.KIJK_MAX_MS)) { camTerug(); return; }
    // rijdend alleen de gids en de rijksmonumenten op de ene regel; de winkels uit de kaart horen bij stilstaan
    var alle = CAM.alle || [], z = CA.zicht(st === 'stil' ? alle : alle.filter(function (q) { return q.bron !== 'osm'; }), RIT.camSpoor, RIT.koers && RIT.koers.koers), zin = CA.regel(z);
    if (open) {
      var beeld = st === 'stil' && !!CAM.stroom, vak = $('#camNamen');
      $('#camBeeld').classList.toggle('toon', beeld);
      $('#camWacht').textContent = beeld ? '' : st === 'stil' ? CAM_ZIN.start : CAM_ZIN.wacht;
      $('#camRegel').textContent = zin;
      vak.replaceChildren.apply(vak, beeld ? CA.labels(z.lijst).map(function (l) {
        var b = el('p', null, { style: 'left:' + l.x.toFixed(1) + '%;top:' + l.y + '%' }); b.appendChild(el('b', l.naam, { 'data-eigen': '' })); b.appendChild(el('span', l.meter + ' meter')); return b;
      }) : []);
      var rij = st === 'stil' && !CAM.richten ? CA.lijst(z) : [];
      $('#camLijstVak').hidden = !rij.length; camLijstIn($('#camLijst'), rij);
      camRichtTeken();
    }
    if (RIT.navAlleen && !CAM.meld) { $('#ritCam').hidden = true; return; }
    if (!CAM.meld) { $('#ritCamZin').textContent = zin; $('[data-knop="camKijk"]').hidden = st !== 'stil'; $('#ritCam').hidden = false; }
    camZeg(z.dicht, nu);
  }
  // Zeggen mag alleen als het echt stil is. Een plek die op deze rit nog zijn eigen verhaal krijgt slaan we over, en op de trekker en de scooter
  // staan de namen alleen op het scherm.
  function camZeg(k, nu) {
    if (!k || RIT.trekker || !stemVrij() || klinkt() || (window.speechSynthesis && window.speechSynthesis.pending) || afslagDichtbij() || !CAM.praat.mag(k.plek.id, nu)) return;
    if (RIT.stops.some(function (s) { return (s.vanStop || s.id) === k.plek.id && !RIT.gehad[s.id]; })) return;
    if (zeg(CA.zin(k))) CAM.praat.zeg(k.plek.id, nu);
  }
  // Nooit stiekem: gaat de app uit beeld, dan gaat alles uit.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') { if (CAM.aan) { camUit(); camMeld(CAM_ZIN.achter); zegRustig(CAM_ZIN.uit); CAM.weg = true; } }
    else if (CAM.weg) { CAM.weg = false; if (!CAM.aan && RIT && RIT.loopt) camMeld(CAM_ZIN.achter); }   // nooit vanzelf weer aan
  });
  window.addEventListener('pagehide', camUit);
  // Telefoon in je zak: een zwart scherm over alles heen, zodat je broekzak nergens op tikt. De gids praat door. Alleen het
  // rondje naar rechts schuiven brengt je terug (met een toetsenbord: Enter op het rondje).
  // Na ZAK_RUST_MS zonder aanraking is het scherm HELEMAAL zwart (ook de tekst en het rondje weg). Een tik laat ze weer zien.
  var ZAK = { x0: 0, sleept: false, rust: null }, ZAK_RUST_MS = 6000;
  function zakWakker() {
    $('#zak').classList.remove('rust');
    clearTimeout(ZAK.rust);
    ZAK.rust = setTimeout(function () { if ($('#zak').hidden) return; if (ZAK.sleept) { zakWakker(); return; } $('#zak').classList.add('rust'); }, window.__lrZakRustMs || ZAK_RUST_MS);
  }
  function zakOpen() {
    if (!RIT || !RIT.loopt) return;
    $('#zak').hidden = false; $('#zakKnop').style.left = '4px';
    schermToon(); zakWakker();
    try { if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(function () {}); } catch (e) { /* dan zonder volledig scherm */ }
    try { $('#zakKnop').focus(); } catch (e) { /* geen probleem */ }
  }
  function zakDicht() {
    if ($('#zak').hidden) return;
    $('#zak').hidden = true; ZAK.sleept = false; clearTimeout(ZAK.rust); $('#zak').classList.remove('rust');
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); } catch (e) { /* dan niet */ }
  }
  function zakRuimte() { return $('#zakSpoor').clientWidth - $('#zakKnop').offsetWidth - 8; }
  $('#zak').addEventListener('pointerdown', zakWakker);
  document.addEventListener('keydown', function () {   // met een toetsenbord: een toets laat het rondje weer zien
    if ($('#zak').hidden) return;
    var sliep = $('#zak').classList.contains('rust');
    zakWakker();
    if (sliep) { try { $('#zakKnop').focus(); } catch (e) { /* geen probleem */ } }
  }, true);
  $('#zakKnop').addEventListener('pointerdown', function (e) { ZAK.sleept = true; ZAK.x0 = e.clientX; try { e.target.setPointerCapture(e.pointerId); } catch (f) { /* dan zonder */ } e.preventDefault(); });
  $('#zakKnop').addEventListener('pointermove', function (e) {
    if (!ZAK.sleept) return;
    var x = Math.max(0, Math.min(zakRuimte(), e.clientX - ZAK.x0));
    ZAK.x = x; $('#zakKnop').style.left = (4 + x) + 'px';
  });
  function zakLos() {
    if (!ZAK.sleept) return;
    ZAK.sleept = false;
    if (O.schuifKlaar(ZAK.x || 0, zakRuimte())) zakDicht(); else $('#zakKnop').style.left = '4px';
    ZAK.x = 0;
  }
  $('#zakKnop').addEventListener('pointerup', zakLos);
  $('#zakKnop').addEventListener('pointercancel', function () { ZAK.sleept = false; ZAK.x = 0; $('#zakKnop').style.left = '4px'; });
  $('#zakKnop').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); zakDicht(); } });
  $('#zakKnop').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); });   // een tik doet niets
  var PIEP = { ctx: null, keren: 0, dubbel: 0 };
  function piepKlaar() {
    try { var C = window.AudioContext || window.webkitAudioContext; if (C && !PIEP.ctx) PIEP.ctx = new C(); if (PIEP.ctx && PIEP.ctx.resume) PIEP.ctx.resume(); } catch (e) { /* dan zonder piep: de afslag staat op het scherm */ }
  }
  function toon(hz, begin) {
    var c = PIEP.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + begin;
    o.type = 'sine'; o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.2);
  }
  function piep(dubbel) {
    if (!magKlinken('piep')) return;
    PIEP.keren++; if (dubbel) PIEP.dubbel++;
    try { if (PIEP.ctx) { toon(880, 0); if (dubbel) toon(1175, 0.25); } } catch (e) { /* geen geluid: het scherm zegt het */ }
  }
  // De afslag die nu gezegd wordt. De tijd erbij is een vangnet: een browser die "klaar" niet meldt houdt zo niets vast.
  function afslagKlinkt() { return STEM.bron === 'afslag' && Date.now() < STEM.afslagTot && !!(window.speechSynthesis && window.speechSynthesis.speaking); }
  // 678/565: klinkt er een verhaal, dan STOPT het even, de afslag wordt gezegd, en het verhaal gaat verder bij het begin van
  // de zin waar het was. (Pauzeren kan niet: de browser heeft een wachtrij, en pauze zet die hele rij stil.) Een kort piepje
  // vooraf: nu komt er iets anders dan het verhaal.
  var VAST_TERUG_S = 3, TEKEN_VERS_MS = 5000;
  function verhaalPunt() {
    var v = STEM.verhaal;
    if (STEM.houd) return STEM.houd.punt;   // het wacht al op een rustig stuk
    if (v && v.naam && window.speechSynthesis && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) return { tekst: v.tekst, vol: v.vol, vanaf: 0, naam: v.naam };   // een naam is zo kort: gewoon opnieuw
    if (!v || !bezigMetVerhaal()) return null;
    if (v.vast) return { sleutel: v.sleutel, tekst: v.tekst, tijd: v.gestart && STEM.audio ? STEM.audio.currentTime || 0 : 0 };
    // Waar de stem was: de browser meldt het per woord. Doet hij dat niet (of niet meer: de laatste melding is te oud), dan
    // schatten we het uit de tijd dat hij bezig is.
    var nu = Date.now(), vers = v.teken != null && nu - v.tekenTijd < TEKEN_VERS_MS;
    // 678/573: `v.vervolg` = dit stuk begon na een afslag. Kom je weer niet verder dan de eerste zin, dan gaat het bij het
    // woord verder (K.hervatPunt): anders hoor je bij veel bochten steeds dezelfde woorden.
    var rel = v.begin == null ? 0 : K.hervatPunt(v.deel, vers ? v.teken : null, (nu - v.begin) * tempoNu() * STEM.perS / 13, v.vervolg ? 0 : null);
    return { sleutel: v.sleutel, tekst: v.tekst, vol: v.vol, vanaf: rel == null ? null : v.basis + rel };
  }
  // `rust` = over hoeveel tellen de volgende afslag gezegd wordt (A.rustS); weggelaten = dat weten we niet, dan gaat het verhaal gewoon door
  function zegAfslag(tekst, dubbel, rust) {
    var punt = verhaalPunt(), houd = STEM.houd ? STEM.houd.sinds : 0;
    haak('afslag');
    if (!magKlinken('afslag')) return;
    // de waarschuwing over een drukke weg wordt uitgepraat: de eerste afslag sluit erachter aan
    if (RIT && Date.now() < (RIT.waarschuwTot || 0)) { telefoonStem(tekst); STEM.afslagTot = RIT.waarschuwTot + Math.max(2500, tekst.length * 90 / tempoNu()); RIT.waarschuwTot = 0; return; }
    STEM.afslagTot = 0;   // een nieuwere afslag gaat voor een oudere
    if (!punt) { zeg(tekst, 'afslag'); STEM.bron = 'afslag'; STEM.afslagTot = Date.now() + Math.max(2500, tekst.length * 90 / tempoNu()); return; }
    if (!STEM.houd) piep(!!dubbel);   // 678/600: twee tonen = nu, een toon = straks
    stil();   // ook een afslag die nog klinkt gaat weg als er een stuk verhaal achter in de rij staat: zie stil()
    telefoonStem(tekst);
    var tot = Date.now() + Math.max(2500, tekst.length * 90 / tempoNu()), sinds = houd;
    if (punt.tijd != null || punt.vanaf != null) {
      // 678/573: komt er vlak hierna WEER een afslag, dan wacht het verhaal tot er even rust is (houdTik). Anders hoor je
      // drie woorden verhaal, een afslag, drie woorden verhaal. Het wacht nooit langer dan HOUD_MAX_MS.
      // 678/767: breng ik je terug naar de route, dan wacht het tot je er bent (navAan)
      if (RIT && RIT.navAlleen) STEM.houd = { punt: punt, sinds: sinds || Date.now() };
      else if (RUST_S > 0 && typeof rust === 'number' && rust < (tot - Date.now()) / 1000 + RUST_S) STEM.houd = { punt: punt, sinds: sinds || Date.now() };
      else verder(punt, tot);
    }
    STEM.bron = 'afslag'; STEM.afslagTot = tot;
  }
  // Het verhaal (of de naam van een plek) gaat verder waar het was. `tot` = zolang klinkt de afslag nog.
  function verder(punt, tot) {
    STEM.hervat++;
    if (punt.tijd != null) startVerhaal(punt.sleutel, punt.tekst, { vanafS: Math.max(0, punt.tijd - VAST_TERUG_S), naAfslag: tot, hervat: true });
    else telefoonStem(punt.vol.slice(punt.vanaf), { sleutel: punt.sleutel, tekst: punt.tekst, vol: punt.vol, basis: punt.vanaf, vervolg: true, naam: punt.naam });
  }
  var RUST_S = window.__lrRustS == null ? 8 : window.__lrRustS, HOUD_MAX_MS = 40000, NAAM_OUD_MS = window.__lrNaamOudMs || 8000, HOUD_TIK_MS = window.__lrHoudTikMs || 1000;
  function houdTik() {
    if (!STEM.houd || afslagKlinkt() || ZEG.bezig || (RIT && RIT.navAlleen)) return;
    var u = RIT && RIT.laatste, s = RIT && RIT.hier ? RIT.hier.snelheid : null;
    var rust = RIT && RIT.afslagen && u ? A.rustS(RIT.afslagen, RIT.voortgang, RIT.vervoer, s, RIT.gezegdAf) : Infinity;
    if (rust < RUST_S && Date.now() - STEM.houd.sinds < HOUD_MAX_MS) return;
    var p = STEM.houd.punt;
    if (p.naam && Date.now() - STEM.houd.sinds > NAAM_OUD_MS) { STEM.houd = null; return; }   // 678/629: een naam van een halve minuut geleden gaat over een plek waar je niet meer bent
    STEM.houd = null;
    verder(p, 0);   // praat de telefoon nog, dan sluit het achteraan
  }
  setInterval(houdTik, HOUD_TIK_MS);
  function metAfslagen(wijzer, benen) {
    if (!A || !wijzer || !wijzer.graf || !benen) return;   // zonder wegennet zijn er geen afslagen: de lijn op de kaart wijst de weg
    RIT.wijzer = wijzer; RIT.benen = benen; RIT.vervoer = keuze.vervoer; RIT.gezegdAf = {};
    RIT.afslagen = A.metAankomst(A.vanBenen(window.Trekkerroute, wijzer.graf, benen), RIT.cum[RIT.cum.length - 1]);
  }
  var KIJK_TOON_M = 300;
  function strookToon(s) {
    var strook = $('#ritAfslag');
    if (!s) { strook.hidden = true; return; }
    if (strook.getAttribute('data-soort') !== s.soort) { $('#afPijl').innerHTML = A.pijl(s.soort); strook.setAttribute('data-soort', s.soort); }
    $('#afAfstand').textContent = s.afstand; $('#afWoord').textContent = s.woord; $('#afStraat').textContent = s.straat;
    strook.hidden = false;
  }
  function afslagStand(u, plek) {
    // 678/634: de stem begint een moment later. Zoveel meter eerder zeggen we het (en noemen we de afstand die je dan nog hebt); op het
    // scherm staat de afstand van nu.
    var eerder = O.eerderM(VERTRAAG, typeof plek.snelheid === 'number' ? plek.snelheid : RIT.snelheid);
    var k = A.kies(RIT.afslagen, u.voortgang + eerder, RIT.vervoer, plek.snelheid, RIT.gezegdAf, RIT.vanafM, plek, eerder);
    var beeld = eerder ? A.kies(RIT.afslagen, u.voortgang, RIT.vervoer, plek.snelheid, RIT.gezegdAf, RIT.vanafM, plek).volgende : k.volgende;
    if (!u.vanRoute) RIT.gezegdAf = k.gezegd;   // 678/767: van de route af zeggen we hem niet, dan is hij ook niet gezegd
    if (u.vanRoute || !beeld) { strookToon(null); return; }
    // 678/563: op een stuk van een vaste route waar we de afslagen niet weten staat dat er, tot de volgende afslag dichtbij is
    var gat = A.inGat(RIT.afslagen, u.voortgang), dichtbij = (k.gezegd[beeld.nr] || 0) > 0;
    // 678/629: "Over 3,7 kilometer: kijk op de kaart" vulde een uur lang het grootste vak: pas laten zien als het er bijna is, en in zo'n stuk smal
    if (!gat && beeld.aanwijzing.soort === 'kijk' && beeld.meter > KIJK_TOON_M) { strookToon(null); return; }
    strookToon(gat && !dichtbij ? A.scherm(gat, 0) : A.scherm(beeld.aanwijzing, beeld.meter));
    // 678/586: bij heen en terug hoor je dat je er bent, ook als er niets te keren valt
    var er = RIT.doel && !RIT.doel.gezegd && u.voortgang >= RIT.doel.m - 40 ? 'Je bent bij ' + RIT.doel.naam + '. ' : '';
    if (er) RIT.doel.gezegd = true;
    if (er && !(k.zeg && k.volgende && k.volgende.aanwijzing.soort === 'keer')) { zegAfslag(er + 'Vanaf hier gaat de route terug.'); return; }
    if (!k.zeg || !k.volgende) return;
    // 678/637: klinkt de vorige zin over DEZE afslag nog ("Over 50 meter rechtsaf"), dan begint er geen nieuwe die hetzelfde zegt ("Over 40 meter rechtsaf"). Het "Nu" gaat
    // altijd door. Was het de laatste waarschuwing, dan komt hij zodra de stem klaar is.
    if (nogDezelfde('m' + Math.round(k.volgende.aanwijzing.opMeter), k.volgende.meter)) { if (k.zeg.nr === k.zeg.van - 1) RIT.gezegdAf[k.volgende.nr] = k.zeg.nr; return; }
    var soort = k.volgende.aanwijzing.soort, punt = magKlinken('afslag') && (bezigMetVerhaal() || (STEM.verhaal && STEM.verhaal.naam));
    // 678/573: "kijk op de kaart" hoor je een keer per rit; daarna is het een piepje en staat het op het scherm
    if (soort === 'kijk') { if (RIT.kijkGezegd) { piep(false); return; } RIT.kijkGezegd = true; }
    // tijdens een verhaal: alleen de eerste aankondiging en het "Nu" gaan voor; wat ertussen zit is een piepje
    if (punt && !k.zeg.erna && !A.onderbreekt(k.zeg.nr, k.zeg.van)) { piep(false); return; }
    RIT.afZei = { wat: 'm' + Math.round(k.volgende.aanwijzing.opMeter) };
    zegAfslag(er + A.zin(k.volgende.aanwijzing, k.volgende.meter, RIT.vervoer, k.zeg.erna), k.zeg.dubbel, A.rustS(RIT.afslagen, u.voortgang + eerder, RIT.vervoer, plek.snelheid, RIT.gezegdAf));
  }
  function nogDezelfde(wat, meter) { return !!RIT.afZei && RIT.afZei.wat === wat && afslagKlinkt() && meter >= A.NU_M; }
  // 678/607: een vaste flitspaal of trajectcontrole vooruit, alleen met de auto. De lijst hoort bij de app; je plek gaat nergens heen. Een afslag die klinkt gaat voor:
  // dan komt de flitspaal een tel later. Op het scherm blijft hij staan tot je er voorbij bent.
  function flitsStand(u, plek) {
    if (!RIT || !RIT.loopt || RIT.trekker || RIT.vrij || rijdtAls() !== 'auto' || instel('flits') === 'uit') return;
    if (RIT.flitsVan !== RIT.lijn) {
      var r = RIT, lijn = RIT.lijn; r.flitsVan = lijn; r.flits = []; r.flitsGehad = {}; r.flitsNu = null;
      soortData().then(function (d) { if (r.lijn === lijn) r.flits = VZ.flitsers(d, lijn); }, function () { /* zonder de lijst rijd je gewoon door */ });
    }
    if (u.vanRoute) return;
    var x = afslagKlinkt() ? null : VZ.flitsNu(RIT.flits, u.voortgang, plek.snelheid, RIT.flitsGehad);
    if (x) { RIT.flitsGehad[x.nr] = 1; RIT.flitsNu = { tot: x.m, tekst: VZ.flitsZin(x, u.voortgang) }; zegAfslag(RIT.flitsNu.tekst, false, A.rustS(RIT.afslagen || [], u.voortgang, 'auto', plek.snelheid, RIT.gezegdAf || {})); }
    if (RIT.flitsNu && u.voortgang < RIT.flitsNu.tot) $('#ritStand').textContent = RIT.flitsNu.tekst;
  }
  // 678/563: een VASTE route. De afslagen zijn bij het bouwen uitgerekend en komen mee met de route; waar de tekening en het
  // wegenbestand het niet eens zijn staat een stuk "kijk op de kaart". Een vaste route rekenen we nooit opnieuw uit.
  var VAST_VERVOER = { W: 'wandelen', F: 'fietsen', A: 'auto' };
  function vasteAfslagen(r) {
    if (!A || !r.afslagen || !VAST_VERVOER[r.code.charAt(0)]) return;   // varen en de pont: geen afslagen
    RIT.vast = true; RIT.vervoer = VAST_VERVOER[r.code.charAt(0)]; RIT.gezegdAf = {};
    RIT.afslagen = A.vast(r.afslagen, r.gaten, RIT.cum[RIT.cum.length - 1]);
    // 678/861: ligt de kruising HEEL ver van de getekende lijn (A2: 79 m), dan kom je er op de lijn nooit dichtbij, en weg van de lijn ben je al "van de route af". Dan is ze geen maat.
    RIT.afslagen.forEach(function (a) {
      if (!a.kruising) return;
      var d = Infinity;
      for (var i = 1; i < RIT.lijn.length; i++) if (RIT.cum[i] > a.opMeter - 300 && RIT.cum[i - 1] < a.opMeter + 300) d = Math.min(d, K.opLijn(RIT.lijn.slice(i - 1, i + 1), [0, 1], a.kruising).afstand);
      if (d > KRUIS_LOS_M && d < Infinity) a.kruisingLos = true;
    });
  }
  var KRUIS_LOS_M = 70;   // dichterbij (Mientwei: 43 m) blijft de afstand tot de kruising tellen
  // Van een vaste route af: terugwijzen. Hoe ver de route ligt en welke kant op, een stippellijn op de kaart, en een keer
  // hardop (dezelfde regel als elders: twee keer achter elkaar van de route af, de plek op dertig meter nauwkeurig).
  // 678/741: hoe onzeker de plek mag zijn om mee te tellen voor "van de route af". In een rijdende auto is 30 meter te streng;
  // is de plek onzekerder dan 30, dan moet je ook verder van de route zijn dan die onzekerheid (anders is het ruis).
  var AF_NAUW_M = { lopen: 30, fiets: 40, auto: 65, trekker: 65, scooter: 45 };
  function afTel(u, plek, nu) {
    var vaag = plek.nauwkeurig > 30 && u.vanRoute && !(u.afstand > plek.nauwkeurig);
    return TR.afTel(RIT.af, u.vanRoute, vaag ? Infinity : plek.nauwkeurig, nu, AF_NAUW_M[voertuigNu]);
  }
  // ---- 678/741: DE WEG TERUG. Elke rit op een route (vast, gekozen, gedeeld, van-naar, op maat, rondje; 678/767) houdt zijn eigen lijn
  // en krijgt, als je eraf bent, een echte weg naar die lijn toe, over de wegen die dit voertuig mag, met afslagen
  // en stem. Hij ligt LOS boven op de route: de route, de plekken en wat je al had veranderen niet. Alles rekent op de telefoon.
  // Lukt het niet, dan zeggen we waarom, hoe ver en welke kant op, en proberen we opnieuw. Alleen op het water een stippellijn.
  var TERUG_ZIN = { af: 'Je bent van de route af. Ik breng je terug.', tegen: 'Je gaat eerst een stuk over de route terug.', keerDaar: 'Daarna keer je om.', begin: 'Je bent nog niet op de route. Ik breng je erheen.', weer: 'Je bent weer op de route.',
    geenWeg: 'Een weg terug lukt hier niet.', net: 'De wegenkaart is nu niet te laden.', ver: 'Je bent te ver van een weg die ik ken.', water: 'Op het water reken ik geen weg uit.', stip: 'De stippellijn is geen weg.' };
  var TERUG_NET_M = 1500;
  function opWater() { return voertuigNu === 'boot' || RIT.vervoer === 'varen'; }
  function zelfTerug() { return !!RIT && !RIT.trekker && !RIT.vrij && !RIT.ov; }
  var SNELWEG_MS = 22, SNELWEG_BIJ_M = 40, SNELWEG_OP_M = 12;   // zo hard, of zo dicht bij de rijbaan: je rijdt op de snelweg
  var VER_WEG_M = 3000, AAN_M = 40, MIS_VERDER_M = 150, KEER_AAN_M = { wandelen: 150, fietsen: 600, auto: 3000 };   // 678/767: zo ver zoeken we de dichtste weg; zo ver mag de route van die weg liggen
  // Het net voor het HELE gebied van de route, bij de start: dan werkt het ook als je onderweg geen bereik hebt.
  function terugNet() {
    var r = RIT; if (!r || opWater() || r.terugW || r.terugBezig) return;
    r.terugBezig = true;
    var v = r.vervoer || rijdtAls(), punten = [], vorig = -TERUG_NET_M;
    r.lijn.forEach(function (p, i) { if (r.cum[i] - vorig >= TERUG_NET_M || i === r.lijn.length - 1) { punten.push(p); vorig = r.cum[i]; } });
    var groot = function () { return groteNet().then(function (n) { return fietsNet(n, 'laag-fiets.json', v); }); };
    (v !== 'wandelen' ? groot() : laad().then(function (d) {
      if (!punten.every(function (p) { return LT.dekt(d.loop, p); })) return groot();
      return loopNet(punten, TERUG_NET_M / 1000).then(function (n) { return R.metEigen(n, eigenPaden); });
    })).then(function (net) {
      r.terugBezig = false; r.terugW = M.reiswijzer(window.Trekkerroute, net, v); r.terugNetMis = false;
      if (r.af) r.af.laatst = null;   // het net is er: meteen proberen
    }, function () { r.terugBezig = false; r.terugNetMis = true; });
  }
  function puntOp(m, lijn, cum) {   // zonder lijn: op de route
    lijn = lijn || RIT.lijn; cum = cum || RIT.cum;
    var i = 0; while (i < cum.length - 2 && cum[i + 1] <= m) i++;
    var f = Math.max(0, Math.min(1, (m - cum[i]) / Math.max(1e-9, cum[i + 1] - cum[i]))), a = lijn[i], b = lijn[i + 1];
    return { lat: a.lat + (b.lat - a.lat) * f, lon: a.lon + (b.lon - a.lon) * f, i: i };
  }
  // 678/790: welk wegvak ligt op de route, en welke kant gaat de route daar op? Geeft kant(net, e): 1 = heen over het wegvak is TEGEN de route in, -1 = terug, 0 = geen van beide
  // (ook als de route er twee keer langs komt, heen en terug). Een vaste route is met de hand getekend: die ligt een paar meter naast de weg.
  function routeRuis() { return RIT.vast ? 12 : 3; }
  function routeKant() {
    // alleen het stuk dat nu komt telt: een heel ander deel van de route, veel later, mag je best tegen de richting in volgen
    if (RIT.kant && RIT.kantVan === RIT.lijn && RIT.kantVt === RIT.voortgang) return RIT.kant;
    var T = window.Trekkerroute, lijn = RIT.lijn, cum = RIT.cum, cel = {}, per = new WeakMap(), ruis = routeRuis(), HOK = 500, vt = RIT.voortgang, ver = Math.max(2000, 3 * A.SLA_M[RIT.vervoer || rijdtAls()]);
    function hok(p) { return Math.floor(p.lat * HOK) + ' ' + Math.floor(p.lon * HOK); }
    for (var i = 0; i < lijn.length - 1; i++) if (cum[i + 1] > vt && cum[i] < vt + ver) for (var n = Math.ceil((cum[i + 1] - cum[i]) / 60) + 1, q = 0; q <= n; q++) {
      var h = hok({ lat: lijn[i].lat + (lijn[i + 1].lat - lijn[i].lat) * q / n, lon: lijn[i].lon + (lijn[i + 1].lon - lijn[i].lon) * q / n }), l = cel[h] || (cel[h] = []); if (l[l.length - 1] !== i) l.push(i);
    }
    function op(l, c, m) { var i = 1; while (i < c.length - 1 && c[i] < m) i++; var f = (m - c[i - 1]) / Math.max(1e-9, c[i] - c[i - 1]); return { lat: l[i - 1].lat + (l[i].lat - l[i - 1].lat) * f, lon: l[i - 1].lon + (l[i].lon - l[i - 1].lon) * f }; }
    function reken(net, e) {
      var l = T.lijnVan(net, e, 'h').map(function (q) { return { lat: q[1], lon: q[0] }; }); if (l.length < 2) return 0;
      var c = K.cumulatief(l), t = c[c.length - 1], uit = 0;
      for (var x = 0; x < 3; x++) {
        var p = op(l, c, t * (0.3 + 0.2 * x)), koers = A.peiling(op(l, c, Math.max(0, t * (0.3 + 0.2 * x) - 5)), op(l, c, Math.min(t, t * (0.3 + 0.2 * x) + 5))), nu = 0, dy = Math.floor(p.lat * HOK), dx = Math.floor(p.lon * HOK), gezien = {};
        for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) (cel[(dy + a) + ' ' + (dx + b)] || []).forEach(function (i) {
          if (gezien[i]) return; gezien[i] = 1; var r = K.richtingen([lijn[i], lijn[i + 1]], [0, 1], p, koers, ruis); if (r.mee.length) nu |= 1; if (r.tegen.length) nu |= 2;
        });
        if (nu !== 1 && nu !== 2) return 0; if (uit && uit !== nu) return 0; uit = nu;
      }
      return uit === 2 ? 1 : -1;
    }
    RIT.kantVan = lijn; RIT.kantVt = vt;
    return (RIT.kant = function (net, e) { var u = per.get(net); if (!u) per.set(net, u = {}); return u[e] === undefined ? (u[e] = reken(net, e)) : u[e]; });
  }
  // 678/767: komt de weg terug onderweg al op de route (vanaf waar je was, en niet verder dan `totM`), dan ben je er daar. Anders reed je over de route zelf naar het gekozen
  // punt, soms zelfs de verkeerde kant op, om daar te keren.
  function knipOpRoute(b, vt, totM) {
    var ruis = routeRuis(), op = b.lijn.map(function (p) { return R.dichtst(RIT, p, vt, totM); });
    for (var i = 1; i < b.lijn.length - 1; i++) {
      if (op[i].afstand > ruis || !(op[i + 1].afstand <= ruis || K.afstandM(b.lijn[i], b.lijn[i + 1]) < 3)) continue;
      var m = op[i].meter, p = puntOp(m); if (Math.abs(m - b.aanM) < 5) return;
      if (K.afstandM(b.lijn[i], p) > ruis) continue;   // hij raakt de route alleen VOOR waar je was: daar rijdt hij nog even mee
      if (b.vakOp(b.cum[i], function (e) { return b.graf.net.randen.ro && b.graf.net.randen.ro[e]; })) continue;   // midden op een rotonde: eerst eraf, anders klopt de getelde afslag niet
      if (!b.keerMag(b.cum[i]) && keertBij(b.lijn.slice(0, i + 1), p)) continue;   // 678/811: hij loopt hier tegen de route in over een weg waar je niet mag keren: nog niet op de route
      b.lijn = b.lijn.slice(0, i + 1); b.opzij = K.afstandM(b.lijn[i], p) > 1; if (b.opzij) b.lijn.push({ lat: p.lat, lon: p.lon });
      b.cum = K.cumulatief(b.lijn); b.aanM = m; b.i = p.i; b.geknipt = b.cum[b.cum.length - 1]; return;
    }
  }
  function keertBij(l, p) { var k = A.aanknik(l, [l[l.length - 1]].concat(RIT.lijn.slice(p.i + 1)), 0); return !!k && k.soort === 'keer'; }
  // Vlak voor de knip: neem je die bocht nog wel? Het net ging er misschien links verder, terwijl jij daar op de route zit en rechts gaat (F2, Spoardyk).
  function echteBocht(b, x) {
    if (!/links|rechts/.test(x.soort)) return true;
    var l = b.lijn.concat(RIT.lijn.slice(b.i + 1, b.i + 6)), c = K.cumulatief(l), op = function (m) { return puntOp(m, l, c); };
    var d = ((A.peiling(op(x.opMeter + 1), op(x.opMeter + 15)) - A.peiling(op(Math.max(0, x.opMeter - 15)), op(x.opMeter - 1)) + 540) % 360) - 180;
    return Math.abs(d) >= 15 && (d < 0) === /links/.test(x.soort);
  }
  // De bocht van de weg terug de route op, vanaf meter `van` bekeken. Een vaste route is getekend en ligt soms een paar meter naast de weg: dat stapje opzij is geen bocht.
  function knikVan(b, van) {
    var l = b.lijn.filter(function (p, i) { return b.cum[i] >= van; }), n = l.length, los = n > 2 && RIT.vast && b.opzij ? l.slice(0, -1) : l;
    return los.length < 2 ? null : A.aanknik(los, [l[n - 1]].concat(RIT.lijn.slice(b.i + 1)), b.lang);
  }
  // Welke plekken sla je over (678/811: ook een zonder verhaal, want die stond als volgende stop op het scherm) als je pas op meter `m` weer op de route komt? Dat zeggen we, een keer per plek.
  function vervalt(vt, m) { return RIT.sm.filter(function (x) { return !RIT.gehad[x.id] && x.meter > vt + 1 && x.meter < m - 10; }).map(function (x) { return RIT.stops.filter(function (s) { return s.id === x.id; })[0]; }).filter(Boolean); }
  function vervalZin(l) {
    RIT.vervalZei = RIT.vervalZei || {};
    if (!l.some(function (s) { return !RIT.vervalZei[s.id]; })) return '';
    l.forEach(function (s) { RIT.vervalZei[s.id] = 1; });
    var n = l.map(zegNaam).filter(function (x, i, a) { return a.indexOf(x) === i; });
    return n.length === 1 ? 'Deze plek vervalt: ' + n[0] + '.' : n.length < 4 ? 'Deze plekken vervallen: ' + n.slice(0, -1).join(', ') + ' en ' + n[n.length - 1] + '.' : 'Deze plekken vervallen: ' + n.slice(0, 2).join(', ') + ' en nog ' + (n.length - 2) + ' andere.';
  }
  // De beste weg terug vanaf `plek`, of { mis: zin }. 678/861: keerde je ergens niet, dan een andere weg, maar alleen als die niet veel langer is dan de weg MET die keervraag.
  var ANDERS_MEER_M = { wandelen: 500 }, ANDERS_MEER_AUTO_M = 3000, WEIGER_BIJ_M = 500;
  var keerGeraakt = false;
  function terugReken(plek) {
    var niet = RIT.nietGekeerd || [];
    if (!niet.length) return terugWeeg(plek, [], false);
    var liefst = niet.some(function (x) { return x.meteen && (RIT.keerWeiger || K.afstandM(plek, x.p) < WEIGER_BIJ_M); }), anders = (keerGeraakt = false, terugWeeg(plek, niet, liefst));
    if (anders.wacht || (!liefst && !keerGeraakt)) return anders;   // 678/866: geen van die plekken speelde mee: zonder die plekken komt er precies hetzelfde uit
    var gewoon = terugWeeg(plek, [], false);
    if (gewoon.wacht || anders.mis) return gewoon;
    return !gewoon.mis && anders.lang > gewoon.lang + (ANDERS_MEER_M[RIT.vervoer || rijdtAls()] || ANDERS_MEER_AUTO_M) ? gewoon : anders;
  }
  function terugWeeg(plek, nietHier, liefstNiet) {
    var vt = RIT.voortgang, eind = RIT.cum[RIT.cum.length - 1], v = RIT.vervoer || rijdtAls(), T = window.Trekkerroute;
    var volgt = RIT.sm.filter(function (x) { return !RIT.gehad[x.id] && x.meter > vt + 1 && RIT.stops.some(function (s) { return s.id === x.id && hoorbaar(s); }); }).map(function (x) { return x.meter; }).sort(function (a, b) { return a - b; })[0];
    var d = R.dichtst(RIT, plek, vt, eind).meter;
    var q = { vervoer: v, vt: vt, eindM: eind, stopM: volgt == null ? null : volgt, dichtstM: d, begonnen: !!RIT.opLijn, beginVerM: K.afstandM(plek, RIT.lijn[0]), dichtstVerM: K.afstandM(plek, puntOp(d)) };
    var beste = null, mis = TERUG_ZIN.geenWeg, geenBegin = false, baanM = null, kant = routeKant(), knipM = vt + 3 * (A.SLA_M[v] || 0), stopT = volgt == null ? eind : volgt;
    // een gevonden weg `w` naar meter `m`: geknipt waar hij op de route komt, en gewogen. Tegen de route in, of er pal tegenin op uitkomen (dan moet je daar keren), weegt zwaar
    function weeg(w, m, p, h, totM) {
      var lijn = w.lijn.slice(), opzij = K.afstandM(lijn[lijn.length - 1], p) > 1;
      if (opzij) lijn.push({ lat: p.lat, lon: p.lon });
      var b = { lijn: lijn, cum: K.cumulatief(lijn), keer: w.keer, aanM: m, i: p.i, w: w, opzij: opzij, graf: w.graf || h.wijzer.graf }, net = b.graf.net, gedaan = 0;
      b.vakOp = function (op, test) { for (var i = 0, tot = 0; i < w.randen.length; i++) if ((tot += net.randen.m[w.randen[i].e]) >= op - 1 || i === w.randen.length - 1) return !!test(w.randen[i].e); return false; };
      b.vol = h.vol || b.graf; b.keerMag = function (op) { var q = puntOp(op, b.lijn, b.cum); if (nietHier.some(function (x) { return K.afstandM(x.p, q) < ZELFDE_KEERPUNT_M; })) { keerGeraakt = true; return false; } return M.keerPlek(T, b.vol, b.lijn, op, v); };
      knipOpRoute(b, vt, totM);
      b.lang = b.cum[b.cum.length - 1]; b.tegenM = 0;
      w.randen.forEach(function (s) { if (gedaan < b.lang - 5) b.tegenM += h.wijzer.tegenM([s], net); gedaan += net.randen.m[s.e]; });
      b.knik = knikVan(b, 0); b.keerAan = !!b.knik && Math.abs(b.knik.hoek) > 135 && b.aanM < eind - 20;
      b.zwaar = b.lang + 4 * b.tegenM + (b.keerAan ? KEER_AAN_M[v] : 0);
      return b;
    }
    // 678/816: keert de weg ergens onderweg waar dat niet mag (van de ene losse rijbaan naar de andere)? Geeft het wegvak na dat keerpunt, -1 = nee, null = ja, maar niet te omzeilen
    function foutKeer(w, b) {
      var a = A.vanBenen(T, b.graf, w.benen || [{ randen: w.randen, beginM: 0 }]).filter(function (x) { return x.soort === 'keer' && x.opMeter > 12 && x.opMeter < b.lang - 5 && !b.keerMag(x.opMeter); })[0];
      if (!a) return -1;
      if (w.benen) return null;
      for (var i = 0, tot = 0; i < w.randen.length - 1; i++) if ((tot += b.graf.net.randen.m[w.randen[i].e]) >= a.opMeter - 2) return w.randen[i + 1].e;
      return null;
    }
    function probeer(wz, m, ver, van, totM) {
      var p = puntOp(m), h = M.metPlekken(wz, [van, p], ver); if (!h) return;
      if (h.geweigerd != null) { if (h.geweigerd === 0) { mis = TERUG_ZIN.geenWeg + ' ' + TERUG_ZIN.ver; geenBegin = true; } return; }
      if (K.afstandM(h.punten[1], p) > AAN_M) return;   // de route ligt daar niet op een weg die mag: geen verzonnen stukje erheen
      // 678/811: het punt op de route schuift soms een paar meter naar de kruising ernaast. Dan is DAT waar je op de route komt: anders lag de laatste bocht tien meter te ver, en was "rechts" opeens "flauw rechts"
      var bijKnoop = R.dichtst(RIT, h.punten[1], Math.max(0, m - 13), Math.min(eind, m + 13)); if (bijKnoop.afstand <= routeRuis()) { m = bijKnoop.meter; p = puntOp(m); }
      if (m < eind - 20) h = M.goedeKant(T, h, A.peiling(p, puntOp(m + 20)), v);
      var grens = totM || Math.max(m, Math.min(knipM, stopT, grensV)), extra = function (x) { return weeg(x, m, p, h, grens).zwaar - K.cumulatief(x.lijn).pop(); };
      var w, fout = 0;
      for (var keren = 0; keren < 5; keren++) {
        w = M.verderVan(T, h, rijKoers(), h.punten[1], v, extra, liefstNiet); if (!w || w.lijn.length < 2) return;
        fout = foutKeer(w, weeg(w, m, p, h, grens)); if (fout === null) return; if (fout < 0) break;
        h = M.zonderVak(T, h, fout);
      }
      if (fout >= 0) return;
      var goed = function () { return K.afstandM(w.lijn[0], h.punten[0]) <= 5 && K.afstandM(w.lijn[w.lijn.length - 1], h.punten[1]) <= 5; };   // de weg moet bij jou beginnen, en op de route eindigen
      if (!goed()) return;
      var c = h.wijzer.net.randen.c;
      // op een autosnelweg keer je nooit om. Past er een rijbaan bij je koers (`baan`), dan is deze de verkeerde; past er geen, dan klopt je koers nog niet
      if (w.keer && v === 'auto' && c[w.randen[0].e] === 0) { if (van.meter != null || baanM != null) return; w.keer = false; }
      var b = weeg(w, m, p, h, grens); if (b.keerAan && !b.keerMag(b.lang)) return;
      b.keerTotM = w.keerTotM; b.kost = b.zwaar - 0.8 * Math.min(b.aanM - vt, A.SLA_M[v]) + (w.keer ? 300 : 0); b.wegM = K.afstandM(plek, b.lijn[0]);
      if (!beste || b.kost < beste.kost - 1) beste = b;
    }
    // 678/767: hoe zoeken we op dit net? Gewoon zoals de rit (zonder snelweg). Lukt dat niet, dan bij de auto ook met de snelweg: wie erop rijdt komt er anders
    // in de berekening nooit af. Rijd je er duidelijk op, dan dat eerst, en vanaf de rijbaan die jouw kant op gaat.
    var grensV = Math.min.apply(null, [eind, RIT.doel && !RIT.doel.gezegd && RIT.doel.m > vt ? RIT.doel.m : eind].concat(RIT.sm.filter(function (x) { return !RIT.gehad[x.id] && x.meter > vt && RIT.stops.some(function (s) { return s.id === x.id && s.eigen; }); }).map(function (x) { return x.meter; })));
    function manieren(wz) {
      var kaal = wz; wz = M.metRoute(kaal, kant); wz.kaalWeg = kaal; var uit = [{ wz: wz, van: plek }]; if (v !== 'auto') return uit;
      var snel = wz.snel ? wz : M.metRoute(M.snelleWijzer(wz.kaalWeg), kant), hard = RIT.hier && RIT.hier.snelheid > SNELWEG_MS, baan = M.snelwegBij(T, wz.net, plek, rijKoers(), SNELWEG_BIJ_M); baanM = baan && baan.meter;
      if (!wz.snel) uit.push({ wz: snel, van: plek });
      if (baan) uit.splice(hard || baan.meter <= SNELWEG_OP_M ? 0 : 1, 0, { wz: snel, van: baan });
      return uit;
    }
    // 678/767: eerst het net van de rit zelf, dan het grote net; eerst vlak bij een weg, dan verder; eerst de gewone punten, dan meer
    var eigen = RIT.wijzer && RIT.wijzer.zelfde && RIT.wijzer.net ? RIT.wijzer : null;
    for (var ver = 0; ver < 2 && !beste; ver++) {
      if (ver && !RIT.terugW && !RIT.terugNetMis) return { wacht: true };   // eerst het grote net, niet ver zoeken op een klein net
      [eigen, RIT.terugW].forEach(function (wz) {
        if (wz && !beste) manieren(wz).forEach(function (x) {
          if (beste) return;
          geenBegin = false;   // ligt JOUW plek bij geen weg van dit net, dan helpen andere punten op de route niet
          [A.aansluitPunten(q), A.meerPunten(q)].forEach(function (punten) { if (!beste) punten.forEach(function (m) { if (!geenBegin) probeer(x.wz, m, ver ? VER_WEG_M : undefined, x.van); }); });
          // 678/767: kilometers terug, of helemaal geen weg terug, terwijl de route vlak voor je ligt? Dan daar
          var gewoon = beste && beste.lang, voor = null, tegenIn = beste && (beste.tegenM > 50 || beste.keerAan);
          if (geenBegin || (beste && gewoon <= A.VOORUIT_SCHEELT_M && !tegenIn)) return;
          function ander(punten, totM) { punten.forEach(function (m) { var was = beste; beste = null; probeer(x.wz, m, ver ? VER_WEG_M : undefined, x.van, totM); if (beste && (!voor || beste.kost < voor.kost)) voor = beste; beste = was; }); }
          if (!beste || gewoon > A.VOORUIT_SCHEELT_M) {
            ander(A.vooruitPunten(d, vt, grensV));
            if (voor && A.liefstVooruit(beste ? gewoon : null, voor.lang, voor.aanM - vt, beste ? voor.aanM - beste.aanM : 0)) { beste = voor; beste.vooruit = true; return; }
          }
          // 678/790: kan het alleen tegen de route in? Kijk dan of je er verderop in de goede richting op kunt, ook als je dan een plek overslaat (dat zeggen we)
          if (!tegenIn) return;
          voor = null; var tot = Math.min(knipM, grensV); ander(A.aansluitPunten(Object.assign({}, q, { stopM: null })).concat([d, tot]).filter(function (m) { return m >= vt && m <= tot; }), tot);
          if (voor && voor.tegenM <= 50 && !voor.keerAan && voor.lang <= beste.lang + M.KEER_LIEVER_M[v]) beste = voor;
        });
      });
    }
    if (!beste) return { mis: mis + (!RIT.terugW && RIT.terugNetMis ? ' ' + TERUG_ZIN.net : '') };
    var w = beste.w, af = A.vanBenen(T, beste.graf, w.benen || [{ randen: w.randen, beginM: 0 }]).filter(function (x) { return beste.geknipt == null || x.opMeter < beste.geknipt - 25 || (x.opMeter < beste.geknipt - 5 && echteBocht(beste, x)); }), k = beste.knik, laatst = af.length ? af[af.length - 1].opMeter : -99, daar = (RIT.afslagen || []).filter(function (a) { return Math.abs(a.opMeter - beste.aanM) <= 6 && (a.straat || a.pad); })[0];
    if (w.eerst && A.soortVan(w.eerst) !== 'rechtdoor') af.unshift({ opMeter: 0, soort: A.soortVan(w.eerst), straat: A.naamVan(beste.graf.net, w.randen[0].e), pad: '' });   // 678/811: je staat op het kruispunt: ook die bocht zeggen
    if (k && laatst > beste.lang - 22) {   // zijn laatste bocht ligt er vlak voor: dan telt alleen het stukje daarna, anders hoor je dezelfde bocht twee keer
      k = beste.lang - laatst >= 4 ? knikVan(beste, laatst - 0.5) : null;
    }
    if (k) { if (daar) { k.straat = daar.straat; k.pad = daar.pad; } af.push(k); }
    // 678/790: de weg terug loopt nog een stuk door over de route, met de afslagen die daar komen: zo hoor je na de laatste bocht meteen de volgende, en nooit een van de andere kant
    // je keert pas in de zijweg, niet nu: dus "Over 70 meter keer je om." en niet alvast "Keer om" op de weg waar hard gereden wordt
    if (w.uitM) af.forEach(function (a) { if (a.soort === 'keer') a.terug = false; });
    verleng(beste);
    (RIT.afslagen || []).some(function (a, i) { if (a.soort === 'kijk' && a.totMeter > beste.aanM) return true; if (a.opMeter >= beste.aanM + 6) af.push(Object.assign({}, a, { opMeter: Math.round(a.opMeter - beste.aanM + beste.lang), van: i })); return false; });
    beste.afslagen = af; beste.gezegd = {}; beste.vervalt = vervalt(vt, beste.aanM); beste.tegen = beste.tegenM > 50 || beste.keerAan;
    return beste;
  }
  // 678/767: ligt de weg terug een eind van je af (een erf, een terrein), dan zeggen we eerst hoe ver en welke kant op. Geen lijn erheen.
  function wegZin(plek) {
    var t = RIT.terugweg, d = t ? K.afstandM(plek, t.lijn[0]) : 0;
    return d > 100 && t.wegM > 40 && K.opLijn(t.lijn, t.cum, plek).afstand > 100 ? ' De weg ligt ' + Math.round(d / 10) * 10 + ' meter naar ' + A.windrichting(A.peiling(plek, t.lijn[0])) + '.' : '';
  }
  function terugWeg() {
    if (RIT && RIT.terugLaag) { RIT.terugLaag.remove(); RIT.terugLaag = null; }
    if (RIT) RIT.terugweg = null;
  }
  // Een dichte dikke lijn met een donkere rand en pijltjes: ook zonder kleur anders dan de gewone route.
  function terugTeken() {
    var t = RIT.terugweg; if (!t || !RIT.kaart || !window.L || (RIT.terugLaag && RIT.terugLaagVan === t && RIT.terugLaagKaart === RIT.kaart)) return;
    if (RIT.terugLaag) RIT.terugLaag.remove();
    var L = window.L, ll = t.lijn.map(function (p) { return [p.lat, p.lon]; }), g = L.layerGroup(), lang = t.cum[t.cum.length - 1];
    g.addLayer(L.polyline(ll, { color: '#111', weight: 13, opacity: 1, className: 'terugRand', interactive: false }));
    g.addLayer(L.polyline(ll, { color: '#FFC400', weight: 7, opacity: 1, className: 'terugLijn', interactive: false }));
    var stap = Math.max(60, lang / 12);
    for (var m = Math.min(stap / 2, lang / 2), i = 0; m < lang; m += stap) {
      while (i < t.cum.length - 2 && t.cum[i + 1] < m) i++;
      var a = t.lijn[i], b = t.lijn[i + 1], f = Math.max(0, Math.min(1, (m - t.cum[i]) / Math.max(1e-9, t.cum[i + 1] - t.cum[i])));
      g.addLayer(L.marker([a.lat + (b.lat - a.lat) * f, a.lon + (b.lon - a.lon) * f], { interactive: false, keyboard: false, icon: L.divIcon({ className: 'terugPijl', iconSize: [18, 18], html: '<span style="transform:rotate(' + A.peiling(a, b).toFixed(0) + 'deg)">\u25b2</span>' }) }));
    }
    g.addTo(RIT.kaart); RIT.terugLaag = g; RIT.terugLaagVan = t; RIT.terugLaagKaart = RIT.kaart;
  }
  function terugMis(plek, nu, zin) {
    var t = A.terug(RIT.lijn, RIT.cum, plek, RIT.voortgang), al = RIT.af.mis;
    RIT.af = TR.naPoging(RIT.af, nu, false); terugWeg(); strookToon(null);
    RIT.terugMis = zin; RIT.misPlek = { lat: plek.lat, lon: plek.lon }; if (!opWater()) navAan(true);
    RIT.afFout = RIT.terugMis + ' ' + t.zin + (opWater() && RIT.kaart ? ' ' + TERUG_ZIN.stip : '');
    if (opWater()) terugStreep(plek, t.punt); else terugStreep(null);
    // op het water heb je bij het begin al "Vaar naar de route" gehoord: dat niet nog een keer
    if (!al && !(opWater() && !RIT.opLijn)) zegAfslag((RIT.opLijn ? 'Je bent van de route af. ' : '') + RIT.terugMis + ' ' + t.zin);
  }
  // 678/767: waar ben je op de weg terug? Met dezelfde regels als op de route zelf: de weg terug komt soms langs zichzelf (over de andere rijbaan van de snelweg, of een
  // doodlopend stuk in en uit), en zonder te onthouden hoe ver je was sprong hij kilometers terug en ging hij opnieuw rekenen.
  // De weg terug met 400 meter route erachter: `lijnV`, `cumV`. `lang` = waar hij op de route komt.
  function verleng(t) {
    var eind = RIT.cum[RIT.cum.length - 1]; t.lang = t.cum[t.cum.length - 1];
    t.lijnV = t.lijn.concat(RIT.lijn.filter(function (p, i) { return RIT.cum[i] > t.aanM + 1 && RIT.cum[i] < t.aanM + 399; }), t.aanM < eind - 2 ? [puntOp(Math.min(eind, t.aanM + 400))] : []); t.cumV = K.cumulatief(t.lijnV);
  }
  var TERUG_OM_M = 200;
  function terugOp(t, plek, nu) {
    var verM = t.opT ? K.verVan((nu - t.opT) / 1000, plek.snelheid, A.SNELHEID[RIT.vervoer || rijdtAls()], plek.nauwkeurig) : 0, w; if (t.opPlek === plek) return t.opNu; if (!t.lijnV) verleng(t);   // een keer per plek
    w = K.volgLijn(t.lijnV, t.cumV, plek, t.opM || 0, 15, verM, t.sprong); t.opPlek = plek; t.opNu = w.o;
    // 678/790: een zijweg in, keren, en over dezelfde meters terug: rijd je al terug, dan ben je ook in de lijst voorbij het keerpunt. Anders wijst hij nog de afslag van de heenweg
    var k = rijKoers(), r = t.keer || k === null || w.o.afstand > 60 ? null : K.richtingen(t.lijnV, t.cumV, plek, k, w.o.afstand + 5), om = r && r.tegen.some(function (m) { return Math.abs(m - w.o.meter) < 5; })
      ? r.mee.filter(function (m) { return m > w.o.meter + 1 && m < w.o.meter + TERUG_OM_M; })[0] : null;
    if (om != null) { var oi = t.cumV.findIndex(function (c) { return c > om; }) - 1; w.o = t.opNu = { meter: om, afstand: w.o.afstand, i: Math.max(0, oi) }; }
    t.sprong = w.sprong; if (w.o.afstand <= 60) { t.opM = Math.max(t.opM || 0, w.o.meter); t.opT = nu; }
    return w.o;
  }
  // 678/767: moet je nog keren? Pas voorbij als je echt terugrijdt. 678/811: we meten hoe ver je bent van een punt een stukje OP de weg terug. Dat ligt achter je: zolang je doorrijdt wordt
  // het verder, en na het keren dichterbij. Zo merkt hij het ook bij wie loopt al na een paar stappen, en niet pas na vijfentwintig meter.
  var KEER_ELKE_MS = 60000, KEER_KIJK_M = 20, KEER_TERUG_M = 5;
  function terugKeert(t, plek) {
    if (!t.keer) return false;
    // ook tot het begin zelf: ligt daar meteen een bocht, dan kom je dichter bij het begin en nog niet bij het punt om de hoek
    var ver = t.keerVer || (t.keerVer = [0, 0]), dichter = Math.max.apply(null, [0, Math.min(KEER_KIJK_M, t.lang)].map(function (m, i) {
      var d = K.afstandM(plek, puntOp(m, t.lijnV, t.cumV)); ver[i] = Math.max(ver[i], d); return ver[i] - d;
    }));
    t.keerN = dichter >= Math.max(KEER_TERUG_M, 0.6 * (plek.nauwkeurig || 0)) ? (t.keerN || 0) + 1 : 0;
    if (t.keerN >= 2) t.keer = false;
    return t.keer;
  }
  // 678/861: vroeg de weg terug om te keren en reed je daar duidelijk door, dan onthouden we die plek voor deze rit en zoeken we een andere weg. Anders kreeg je na een rondje van
  // kilometers dezelfde vraag weer (Dammenseweg). Duidelijk door = twee metingen ruim voorbij het keerpunt (met de onnauwkeurigheid erbij), nog steeds de kant op waarheen je aankwam.
  // Dat geldt ook voor "Keer om als het kan" (`meteen`: het keerpunt is waar je was toen we het vroegen), maar pas veel later: "als het kan" geeft je de tijd om een plek te zoeken.
  // Keer je daarna alsnog, dan vergeten we het weer.
  var KEERPUNT_BIJ_M = 30, ZELFDE_KEERPUNT_M = 100, KEER_DOOR_M = { wandelen: 40, fietsen: 60 }, KEER_DOOR_AUTO_M = 100, KEER_METEEN_M = { wandelen: 150, fietsen: 400 }, KEER_METEEN_AUTO_M = 600, KEER_LAAT_M = { wandelen: 100, fietsen: 150 }, KEER_LAAT_AUTO_M = 200, KEER_LAAT_MS = 180000, KEER_LOS_M = 500;
  function koersVerschil(a, b) { return Math.abs((a - b + 540) % 360 - 180); }
  function keerWacht(x) { var w = RIT.keerWacht || (RIT.keerWacht = []); if (!w.some(function (y) { return y.meteen === x.meteen && K.afstandM(y.p, x.p) < ZELFDE_KEERPUNT_M; })) w.push(x); }
  function keerGezien(t, plek) {
    if (t.keerPt === undefined) {
      var a = t.afslagen.filter(function (x) { return x.soort === 'keer' && x.opMeter < t.lang + 1; })[0];
      t.keerPt = a ? { p: puntOp(a.opMeter, t.lijnV, t.cumV), koers: A.peiling(puntOp(Math.max(0, a.opMeter - 15), t.lijnV, t.cumV), puntOp(a.opMeter, t.lijnV, t.cumV)) } : null;
    }
    if (t.keerPt && K.afstandM(plek, t.keerPt.p) < KEERPUNT_BIJ_M + Math.min(30, plek.nauwkeurig || 0)) keerWacht({ p: t.keerPt.p, koers: t.keerPt.koers, meteen: false, n: 0 });
  }
  // Elke plek een keer. Geeft true als er net een keerpunt bij kwam dat je negeerde.
  function keerKijk(plek, nu) {
    var k = rijKoers(), nieuw = false, v = RIT.vervoer || rijdtAls(), ruis = plek.nauwkeurig || 0;
    if (k === null || RIT.keerPlek === plek) return false;
    RIT.keerPlek = plek;
    RIT.nietGekeerd = (RIT.nietGekeerd || []).filter(function (x) {   // alsnog gekeerd: je rijdt kort daarna terug naar die plek
      var d = K.afstandM(plek, x.p), laat = x.meteen ? (KEER_METEEN_M[v] || KEER_METEEN_AUTO_M) + 100 : KEER_LAAT_M[v] || KEER_LAAT_AUTO_M;
      if (koersVerschil(k, x.koers) <= 60) x.ver = Math.max(x.ver, d);
      var terug = nu - x.t < KEER_LAAT_MS && koersVerschil(k, x.koers) > 120 && x.ver < laat + ruis && d < laat + ruis;   // was je al veel verder, dan keerde je niet voor die vraag
      if (terug && x.meteen) RIT.keerWeiger = false;
      return !terug;
    });
    RIT.keerWacht = (RIT.keerWacht || []).filter(function (x) {
      var d = K.afstandM(plek, x.p), voorbij = d * Math.cos((A.peiling(x.p, plek) - x.koers) * Math.PI / 180);
      var door = (x.meteen ? KEER_METEEN_M[v] || KEER_METEEN_AUTO_M : KEER_DOOR_M[v] || KEER_DOOR_AUTO_M) + ruis;
      if (koersVerschil(k, x.koers) > 120 || d > door + KEER_LOS_M) return false;
      x.n = koersVerschil(k, x.koers) <= 60 && voorbij >= door ? x.n + 1 : 0;
      if (x.n < 2) return true;
      RIT.nietGekeerd.push({ p: x.p, koers: x.koers, meteen: x.meteen, t: nu, ver: d }); if (x.meteen) RIT.keerWeiger = true; nieuw = x;
      return false;
    });
    return nieuw;
  }
  var ERVAN_M = { wandelen: 25 };   // 678/811: zover van de weg terug rijd je anders (gewoon 50 m); lopend is dat bijna veertig tellen de verkeerde kant op
  function terugAf(u, plek) {
    var nu = Date.now();
    if (!u.vanRoute) {
      if (RIT.terugweg || RIT.terugMis) {
        var zeiHet = !!RIT.terugweg, zeker = RIT.weerVerval && RIT.weerVerval.length; terugWeg(); RIT.terugMis = ''; RIT.afFout = ''; terugStreep(null);
        if (zeker || (zeiHet && !(RIT.weerT && nu - RIT.weerT < 60000))) RIT.weerWacht = nu;
      }
      if (RIT.weerWacht && !afslagKlinkt()) {   // 678/790: een bocht die nog klinkt wordt uitgepraat
        if (nu - RIT.weerWacht < 15000) { RIT.weerT = nu; zegAfslag([vervalZin(RIT.weerVerval || []), TERUG_ZIN.weer].filter(Boolean).join(' ')); }
        RIT.weerWacht = 0; RIT.weerVerval = null;
      }
      RIT.af = afTel(u, plek, nu).stand; RIT.keerWacht = null; RIT.keerWeiger = false;
      return;
    }
    if (RIT.terugMis && RIT.af && RIT.misPlek && K.afstandM(plek, RIT.misPlek) > MIS_VERDER_M) RIT.af.laatst = null;   // 678/767: verplaatst: meteen opnieuw proberen
    var tel = afTel(u, plek, nu); RIT.af = tel.stand; RIT.weerWacht = 0;
    if (!RIT.terugweg && !RIT.terugMis && RIT.opLijn && !RIT.achter) RIT.afFout = A.terug(RIT.lijn, RIT.cum, plek, RIT.voortgang).zin;   // tot de weg er is: hoe ver en welke kant op
    var t = RIT.terugweg; if (t) keerGezien(t, plek);
    var geweigerd = keerKijk(plek, nu), vraagtWeer = !!(geweigerd && t && (geweigerd.meteen ? t.keer : t.keerPt && K.afstandM(t.keerPt.p, geweigerd.p) < ZELFDE_KEERPUNT_M));   // vraagt de weg van nu nog hetzelfde: meteen een andere
    var op = t && terugOp(t, plek, nu), ver = ERVAN_M[RIT.vervoer || rijdtAls()] || 50, ervan = op && !t.keer && op.afstand <= 60 && op.meter < (t.opM || 0) - ver - (plek.nauwkeurig || 0) || op && op.afstand > Math.max(ver, (plek.nauwkeurig || 0) + 20) && K.afstandM(plek, t.van) > ver;   // ook als je hem achterstevoren rijdt   // stilstaan naast de weg is niet "anders rijden"
    var geenKeer = function (w) { return M.keerTot(window.Trekkerroute, w.vol, plek, rijKoers(), RIT.vervoer || rijdtAls(), true) <= 0; };   // hier staat er nooit "Keer om"
    var teLaat = !!t && t.keer && (K.afstandM(plek, t.van) > t.keerTotM || geenKeer(t));   // 678/811: zo kom je op een weg waar je niet mag keren: dan een andere weg terug, meteen
    if ((tel.opnieuw && (!t || ervan)) || teLaat || vraagtWeer) {
      if (opWater()) { terugMis(plek, nu, TERUG_ZIN.water); return; }
      var n = terugReken(plek);
      if (n.wacht) { terugNet(); return; }
      if (n.mis) { terugMis(plek, nu, n.mis); if (RIT.terugNetMis) { RIT.terugNetMis = false; terugNet(); } return; }
      RIT.af = TR.naPoging(RIT.af, nu, true); RIT.terugMis = ''; RIT.afFout = ''; terugStreep(null);
      var mag = !(n.keer && t && t.keer) && opnieuwZeg(nu), zin = (mag ? (RIT.opLijn ? TERUG_ZIN.af : TERUG_ZIN.begin) : '') + (n.tegen && !(t && t.tegen) ? (mag ? ' ' : '') + TERUG_ZIN.tegen + (n.keerAan ? ' ' + TERUG_ZIN.keerDaar : '') : '') + (n.keer && !(t && t.keer) ? (mag || (n.tegen && !(t && t.tegen)) ? ' ' : '') + KEER_ZIN : '');
      n.van = { lat: plek.lat, lon: plek.lon };
      if (n.keer && rijKoers() !== null) keerWacht({ p: n.van, koers: rijKoers(), meteen: true, n: 0 });
      RIT.terugweg = t = n; op = terugOp(n, plek, nu); ervan = false; navAan(true);
      var weg = vervalZin(n.vervalt || []); if (weg) zin = zin.indexOf(KEER_ZIN) >= 0 ? zin.replace(KEER_ZIN, weg + ' ' + KEER_ZIN) : zin + (zin ? ' ' : '') + weg;
      if (n.keer && zin.indexOf(KEER_ZIN) >= 0) RIT.keerT = nu;
      if (zin) { zegAfslag(zin); RIT.waarschuwTot = STEM.afslagTot; }
    }
    if (RIT.terugMis && !t) { var x = A.terug(RIT.lijn, RIT.cum, plek, RIT.voortgang); RIT.afFout = RIT.terugMis + ' ' + x.zin + (opWater() && RIT.kaart ? ' ' + TERUG_ZIN.stip : ''); if (opWater()) terugStreep(plek, x.punt); }
    if (!t) return;
    terugStreep(null); terugTeken();
    if (terugKeert(t, plek)) {   // 678/767: je moet nog keren: dan geen afslagen, die liggen achter je
      strookToon({ soort: 'keer', afstand: '', woord: 'Keer om', straat: 'als het kan' });
      if (nu - (RIT.keerT || 0) >= KEER_ELKE_MS && !(plek.snelheid < 1)) { RIT.keerT = nu; zegAfslag(KEER_ZIN); }
      return;
    }
    if (ervan) { strookToon(null); return; }
    var eerder = O.eerderM(VERTRAAG, typeof plek.snelheid === 'number' ? plek.snelheid : RIT.snelheid), v = RIT.vervoer || rijdtAls();
    var k = A.kies(t.afslagen, op.meter + eerder, v, plek.snelheid, t.gezegd), beeld = A.kies(t.afslagen, op.meter, v, plek.snelheid, t.gezegd).volgende;
    // 678/811: keer je straks in een zijweg, dan hoor je dat pas als je daar rijdt. Op de weg van 80 zelf staat er nooit "Keer om", ook niet als je die zijweg voorbij reed
    if (beeld && beeld.aanwijzing.soort === 'keer' && geenKeer(t)) { strookToon({ soort: 'rechtdoor', afstand: '', woord: 'Rechtdoor', straat: '' }); return; }
    t.gezegd = k.gezegd;
    strookToon(beeld ? A.scherm(beeld.aanwijzing, beeld.meter) : null);
    if (!k.zeg || !k.volgende) return;
    var zg = A.zin(k.volgende.aanwijzing, k.volgende.meter, v, k.zeg.erna); RIT.terugZei = RIT.terugZei || {};
    if (RIT.terugZei[zg] && nu - RIT.terugZei[zg] < 60000) return;   // dezelfde zin hoogstens eens per minuut, ook na opnieuw rekenen
    RIT.terugZei[zg] = nu; zegAfslag(zg, k.zeg.dubbel, A.rustS(t.afslagen, op.meter + eerder, v, plek.snelheid, t.gezegd));   // een verhaal dat speelt wacht tot er rust is
  }
  // Weer bereik: meteen opnieuw proberen.
  window.addEventListener('online', function () { if (RIT && RIT.loopt && RIT.terugMis) { RIT.terugNetMis = false; if (RIT.af) RIT.af.laatst = null; terugNet(); } });
  // De trekker en de scooter rekenen hun rit opnieuw uit (trekkerAf); dit is wat je dan hoort.
  var NAAR_NIEUW = 'Je bent nog niet op de route. Ik reken vanaf waar je bent.';
  // 678/586: wie een andere weg blijft volgen hoort het hoogstens eens per minuut; de nieuwe route komt er elke keer.
  function opnieuwZeg(nu) { if (RIT.opnieuwT && nu - RIT.opnieuwT < 60000) return false; RIT.opnieuwT = nu; return true; }
  function rijKoers() { return RIT.koers && typeof RIT.koers.koers === 'number' ? RIT.koers.koers : null; }
  // Wat je hoort bij een nieuwe route. De eerste afslag sluit erachter aan (678/629: die kapte deze zin af). Keren zeggen we altijd.
  var KEER_ZIN = 'Keer om als het kan.';
  function afZeg(nu, keer) {
    var mag = opnieuwZeg(nu); if (mag) RIT.nieuwT = nu;   // ook de balk "Nieuwe route" hoogstens eens per minuut: wie zijn eigen weg volgt ziet anders steeds een ander scherm
    var z = (mag ? (RIT.opLijn ? TR.OPNIEUW_ZIN : NAAR_NIEUW) : '') + (keer ? (mag ? ' ' : '') + KEER_ZIN : '');
    if (!z || !magKlinken('afslag')) return;
    zegAfslag(z); RIT.waarschuwTot = STEM.afslagTot;
  }
  // Je weet dat je moet keren: tot je weer een stukje op de lijn rijdt zwijgen de afslagen, en staat het in de balk.
  function keerNog(u) { if (RIT.keer && !u.vanRoute && u.voortgang >= KEER_KLAAR_M) RIT.keer = false; return !!RIT.keer; }
  var KEER_KLAAR_M = 25;
  // 678/596: onderweg wisselen tussen de mooie en de snelle weg. Alleen bij een reis waar dat verschil maakt. Van waar je nu bent, langs elk punt dat nog
  // komt (je eigen punten, het keerpunt), naar hetzelfde eind. Lukt een stuk niet, dan verandert er niets.
  function andereWegKan() { return !!(tussenKan() && RIT.stijl); }
  function andereWegToon() {
    var b = $('[data-knop="andereWeg"]'); b.hidden = !andereWegKan(); if (b.hidden) return;
    b.textContent = RIT.wijzer.snel ? 'Neem de mooie weg' : voertuigNu === 'auto' ? 'Neem de snelste weg' : 'Neem de kortste weg';
  }
  function andereWeg() {
    if (!andereWegKan()) return;
    var hier = RIT.hier, delen = [], lijn = [], tot = RIT.cum[RIT.cum.length - 1];
    if (!hier) { $('#ritStand').textContent = TUSSEN_ZIN.wacht; return; }
    var h = M.metPlekken(RIT.wijzer, [{ lat: hier.lat, lon: hier.lon }]);   // je plek zelf aan de weg, niet pas het volgende kruispunt
    if (!h || h.geweigerd != null) { $('#ritStand').textContent = TUSSEN_ZIN.hierVer; return; }
    var wz = h.wijzer.snel ? h.wijzer.gewoon : M.snelleWijzer(h.wijzer), snel = !!wz.snel, van = h.punten[0];
    var goed = RIT.benen.filter(function (b) { return b.eindM > RIT.voortgang + 50; }).every(function (b) {
      for (var i = 0; i < RIT.cum.length - 1 && RIT.cum[i] < b.eindM - 0.5;) i++;
      var w = wz.opnieuw(van, RIT.lijn[i]); if (!w) return false;
      delen.push({ randen: w.randen, meters: K.cumulatief(w.lijn).pop() }); lijn = lijn.concat(w.lijn); van = RIT.lijn[i];
      return true;
    });
    meerWissel();
    if (!goed || !delen.length) { zegAfslag('Een andere weg lukt hier niet.'); $('#ritStand').textContent = 'Een andere weg lukt hier niet.'; return; }
    var oud = tot - RIT.voortgang, n = A.omleiden(RIT, { lijn: lijn, delen: delen }, tot, RIT.stops, RIT.gehad), nieuw = n.cum[n.cum.length - 1];
    var weg = RIT.stops.filter(function (s) { return !RIT.gehad[s.id] && !n.sm.some(function (x) { return x.id === s.id; }); });
    RIT.wijzer = wz; RIT.af = null; bewaar(STIJL_SLEUTEL, snel ? 'snel' : 'mooi');
    var zin = Math.abs(nieuw - oud) < 100 ? 'Van hier is dat dezelfde weg.' : (!snel ? 'Je neemt nu de mooie weg.' : voertuigNu === 'auto' ? 'Je neemt nu de snelste weg.' : 'Je neemt nu de kortste weg.');
    nieuweLijn(n, zin, weg); zegAfslag(zin + ' Nog ' + K.afstandTekst(nieuw).replace('op ', '') + ' tot het eind.');
    ritPlek({ lat: hier.lat, lon: hier.lon });
  }
  // ---- 678/623: EEN ANDERE ROUTE, voor je begint of onderweg. anders.js zoekt een weg die echt anders loopt en niet veel langer is; jij vergelijkt en
  // kiest. Alleen bij een reis die we zelf uitrekenden (en bij de trekker en de scooter): een vaste route, een rondje, de boot en de pont nooit.
  var N = window.LRAnders, AR = { x: null, kaart: null, nr: 0 };
  var AR_ZIN = { zoek: 'Ik zoek een andere route...', geen: 'Er is geen echte andere route. Elke andere weg is veel langer of bijna gelijk.', ja: 'Je neemt nu de andere route.' };
  function andersKan() {
    if (!RIT || RIT.vast || RIT.vrij || RIT.ov || RIT.lus || !RIT.maat || !RIT.maat.reis) return false;
    return RIT.trekker ? !!(RIT.net && RIT.net.randen.id && RIT.vraag) : !!(RIT.wijzer && RIT.wijzer.zelfde && RIT.benen && RIT.bron);
  }
  function andersWeg() { AR.nr++; AR.x = null; if (AR.kaart) { AR.kaart.remove(); AR.kaart = null; } }
  function andersDicht() { andersWeg(); $('#anders').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0); if (RIT && RIT.kaart) RIT.kaart.invalidateSize(false); }
  // 678/629: rijd je door, dan komt na twintig tellen de kaart met de afslagen vanzelf terug.
  var ANDERS_VER_M = 60, ANDERS_OPEN_MS = window.__lrAndersMs || 20000;
  function andersTik() { if (!$('#anders').hidden && RIT && RIT.loopt && RIT.hier && RIT.hier.snelheid > PAG_WEG_MS && Date.now() - AR.sinds > ANDERS_OPEN_MS) andersDicht(); }
  function andersOpen() {
    if (!andersKan()) return;
    if (RIT.loopt && !RIT.hier) { $('#padZin').textContent = TUSSEN_ZIN.wacht; return; }
    if (!$('#ritMeer').hidden) meerWissel();
    andersWeg(); var nr = AR.nr; AR.sinds = Date.now(); AR.hier = RIT.hier;
    $('#anders').hidden = false; $('#rit').hidden = true; window.scrollTo(0, 0);
    $('#andersKop').textContent = 'Andere route'; $('#andersZin').textContent = AR_ZIN.zoek; $('#andersWel').hidden = true; $('[data-knop="andersJa"]').hidden = true;
    setTimeout(function () {   // eerst laten zien dat we zoeken, dan rekenen
      if (nr !== AR.nr || !andersKan()) return;
      var x = RIT.trekker ? andersTrekker() : andersReis();
      if (!x || x.fout) { $('#andersZin').textContent = x ? x.fout : AR_ZIN.geen; return; }
      AR.x = x; andersToon(x);
    }, 40);
  }
  function arMin(m) { return M.tijd(Math.max(2, Math.ceil(m - 1e-9))); }
  function andersTrekker() {
    var T = window.Trekkerroute, u = RIT.trekker, vol = RIT.netVol || RIT.net, loopt = RIT.loopt, v = loopt ? RIT.voortgang : 0, tot = RIT.cum[RIT.cum.length - 1], plek = RIT.hier;
    var x = N.zoekTrekker(T, TR, vol, u, function (net) { if (!loopt) return TR.reis(T, net, RIT.vraag); var y = trekkerVanHier(net, plek); y.u.netHier = y.net; return y.u; }, v);
    if (x && x.u.netHier) x.net = x.u.netHier;   // 678/629: die route begint op jouw plek, op een kopie van het net
    if (!x) return null;
    var rij = function (l) { return { lijn: l, meters: K.cumulatief(l).pop() }; }, oud = rij(RIT.lijn.filter(function (_, i) { return RIT.cum[i] >= v - 0.5; }));
    return { trekker: true, u: x.u, net: x.net, netVol: vol, lijn: x.u.lijn, oudLijn: oud.lijn, rijen: [['Afstand', M.km(x.u.meters), M.km(tot - v)], ['Tijd', arMin(x.u.minuten), arMin(u.minuten * (tot - v) / tot)],
      ].concat(v ? [] : [['Drukke weg', M.km(N.grootM(x.net, x.u.randen)), M.km(N.grootM(RIT.net, u.randen))]]), zin: N.verschilZin(x.u.meters, x.u.minuten, tot - v, u.minuten * (tot - v) / tot) };
  }
  function andersReis() {
    var T = window.Trekkerroute, w = RIT.wijzer, benen = RIT.benen, hier = null, d = RIT.bron.d, v = RIT.loopt ? RIT.voortgang : 0;
    if (RIT.loopt) {
      var h = M.metPlekken(w, [{ lat: RIT.hier.lat, lon: RIT.hier.lon }]);
      if (!h || h.geweigerd != null) return { fout: TUSSEN_ZIN.hierVer };
      w = h.wijzer; benen = h.benen(RIT.benen); hier = h.punten[0];
    }
    var delen = N.delenVan(T, w, benen, RIT.vervoer, hier, v), x = N.zoek(T, w, delen, RIT.vervoer, !!w.snel);
    if (!x) return null;
    x.wijzer = N.wijzerMet(w, x.naast, x.delen); x.oudLijn = N.plak(delen);
    var eigen = RIT.stops.filter(function (s) { return s.eigen; }), tel = function (lijn) {   // de verhalen die je op deze lijn nog kunt horen, elk een keer
      var gezien = {};
      plekkenLangs(d, lijn, K.cumulatief(lijn), keuze.themas.slice(), eigen).stops.forEach(function (s) { if (!RIT.gehad[s.id]) hoorbaarLijst(s).forEach(function (q) { gezien[sleutelVan(s, q)] = 1; }); });
      return Object.keys(gezien).length;
    };
    var druk = function (r) { return RIT.vervoer === 'auto' ? N.grootM(w.net, r) : N.druk(w.net, r); }, a = druk(N.alleRanden(x.delen)), b = druk(N.alleRanden(delen));
    x.rijen = [['Afstand', M.km(x.meters), M.km(x.oud.meters)], ['Tijd', arMin(x.minuten), arMin(x.oud.minuten)], ['Verhalen', String(tel(x.lijn)), String(tel(x.oudLijn))]];
    if (a != null && b != null) x.rijen.push(['Drukke weg', M.km(a), M.km(b)]);
    x.zin = N.verschilZin(x.meters, x.minuten, x.oud.meters, x.oud.minuten);
    return x;
  }
  function andersToon(x) {
    $('#andersKop').textContent = 'Welke route wil je?'; $('#andersZin').textContent = x.zin; $('#andersWel').hidden = false; $('[data-knop="andersJa"]').hidden = false;
    var tb = $('#andersTabel'), kop = el('tr'); tb.textContent = '';
    ['', 'Andere route', 'Mijn route'].forEach(function (k) { kop.appendChild(k ? el('th', k, { scope: 'col' }) : el('td')); }); tb.appendChild(kop);
    x.rijen.forEach(function (r) { var rij = el('tr'); rij.appendChild(el('th', r[0], { scope: 'row' })); rij.appendChild(el('td', r[1])); rij.appendChild(el('td', r[2] == null ? 'weet ik niet' : r[2])); tb.appendChild(rij); });
    if (!window.L) { geenKaart($('#andersKaart')); $('#andersLijnen').hidden = true; return; }
    $('#andersKaart').hidden = false; $('#andersLijnen').hidden = false;
    var L = window.L, k = L.map('andersKaart', { zoomSnap: 0.25 }), op = function (l) { return l.map(function (p) { return [p.lat, p.lon]; }); };
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap-bijdragers' }).addTo(k); k.attributionControl.setPrefix(false);
    k.fitBounds(L.latLngBounds(op(x.lijn).concat(op(x.oudLijn))), { padding: [20, 20], animate: false });
    L.polyline(op(x.lijn), { color: '#EEFF00', weight: 9, opacity: 1 }).addTo(k); L.polyline(op(x.lijn), { color: '#0B3D5C', weight: 2, opacity: 1 }).addTo(k);
    L.polyline(op(x.oudLijn), { color: 'var(--blauw)', weight: 5, opacity: 1, dashArray: '3 11', className: 'oudeLijn' }).addTo(k);
    if (RIT.loopt && RIT.hier) L.circleMarker([RIT.hier.lat, RIT.hier.lon], { radius: 10, color: '#fff', weight: 3, fillColor: '#1A73E8', fillOpacity: 1 }).bindTooltip('Hier ben je').addTo(k);
    AR.kaart = k; k.invalidateSize(false);
  }
  function andersJa() {
    var x = AR.x, loopt = !!(RIT && RIT.loopt); if (!x || !andersKan()) return;
    if (loopt && AR.hier && K.afstandM(AR.hier, RIT.hier) > ANDERS_VER_M) x = x.trekker ? andersTrekker() : andersReis();   // 678/629: je bent doorgereden: opnieuw, vanaf waar je NU bent
    andersDicht();
    if (!x || x.fout) { zegAfslag('Een andere weg lukt hier niet.'); $('#ritStand').textContent = 'Een andere weg lukt hier niet.'; return; }
    if (!loopt) {
      if (x.trekker) { trToon(x.u, x.net, RIT.trNamen.van, RIT.trNamen.naar, RIT.vraag, x); return; }
      var u = N.reisVan(RIT.maat.reis, x); if (u.langs) u.langs = M.langs(x.wijzer.net, N.alleRanden(x.delen));
      reisToon(RIT.bron.d, RIT.bron.w, { u: u, wijzer: x.wijzer }); return;
    }
    var hier = { lat: RIT.hier.lat, lon: RIT.hier.lon }, over;
    if (x.trekker) { RIT.net = x.net; RIT.netVol = x.netVol; RIT.af = null; trekkerNieuw(x.u); over = x.u.meters; }
    else {
      // de plekken langs de nieuwe weg komen erbij; wat je al had blijft gehad
      var tot = RIT.cum[RIT.cum.length - 1], nieuw = plekkenLangs(RIT.bron.d, x.lijn, K.cumulatief(x.lijn), keuze.themas.slice(), RIT.stops.filter(function (s) { return s.eigen; }));
      var was = RIT.stops.filter(function (s) { return !RIT.gehad[s.id]; }), n = A.omleiden(RIT, { lijn: x.lijn, delen: x.delen.map(function (q) { return { randen: q.randen, meters: K.cumulatief(q.lijn).pop() }; }) }, tot, [], RIT.gehad);
      n.sm = nieuw.sm.filter(function (s) { return !RIT.gehad[s.id]; });
      RIT.stops = nieuw.stops.concat(RIT.stops); RIT.namen = K.ritNamen(nieuw.stops);
      RIT.wijzer = x.wijzer; RIT.af = null; RIT.stijl = null; over = n.cum[n.cum.length - 1];
      nieuweLijn(n, AR_ZIN.ja, was.filter(function (s) { return !n.sm.some(function (q) { return q.id === s.id; }); }));
    }
    zegAfslag(AR_ZIN.ja + ' Nog ' + K.afstandTekst(over).replace('op ', '') + ' tot het eind.');
    ritPlek(hier);
  }
  // De rit gaat verder op een nieuwe lijn (van de route af, of een tussenstop). Niets verdwijnt stil: een plek die niet meer
  // op je weg ligt noemen we.
  function nieuweLijn(n, zin, weg) {
    if (RIT.kaart) RIT.kaart.remove();
    RIT.stops = n.sm.map(function (x) { return RIT.stops.filter(function (s) { return s.id === x.id; })[0]; });
    RIT.lijn = n.lijn; RIT.cum = n.cum; RIT.sm = n.sm; RIT.benen = n.benen; RIT.maat.stukken = n.stukken;
    RIT.afslagen = A.metAankomst(A.vanBenen(window.Trekkerroute, RIT.wijzer.graf, n.benen), n.cum[n.cum.length - 1]);
    terugWeg(); RIT.terugW = null; RIT.terugMis = '';
    RIT.voortgang = 0; RIT.goedT = 0; RIT.sprong = 0; RIT.gezegdAf = {}; RIT.kaart = null; RIT.ik = null; RIT.laatste = null; RIT.afFout = '';
    if (RIT.doel && !RIT.doel.gezegd) { var dl = K.opLijn(n.lijn, n.cum, RIT.doel); if (dl.afstand <= 40) RIT.doel.m = dl.meter; else RIT.doel = null; }
    eindZet();
    weg = weg.filter(function (s) { return !RIT.stops.some(function (q) { return q.id === s.id; }); });   // 678/712: het eindverhaal kwam net terug; dat is dus niet weg
    RIT.opnieuw = (RIT.opnieuw || 0) + 1;
    $('#ritUitleg').textContent = zin + (weg.length ? ' Niet meer op je weg: ' + weg.map(schermNaam).join(', ') + '.' : '');
    $('#ritUitleg').hidden = false;
    maatLijst(); tekenKaart();
  }
  // 678/569: een TUSSENSTOP tijdens een rit die we zelf uitrekenden (een rondje, of een reis van A naar B). Je zoekt een adres
  // of tikt op de kaart; de app zegt hoeveel het om is en jij beslist. De weg gaat van waar je bent naar de stop, en daarna
  // naar het eind van het stuk waar je op was; vandaar loopt de oude route gewoon door. Een nieuwe stop komt in de plaats van
  // een stop waar je nog niet was. Typen kan alleen als je (bijna) stilstaat; de kaart en de knoppen werken altijd.
  // Niet bij een vaste route (die rekenen we nooit opnieuw uit), niet bij varen, niet in de trekkerroute.
  var TUSSEN_ID = 'tussenstop', TYP_STIL_MS = 1.5, OP_JE_WEG_M = 100, TUSSEN = { kaart: null, stip: null, punt: null, voorstel: null };
  var TUSSEN_ZIN = { wacht: 'Ik weet nog niet waar je bent. Wacht even.', leeg: 'Nog geen plek gekozen.',
    ver: 'Die plek ligt te ver van een weg die ik ken.', hierVer: 'Je bent nu te ver van een weg die ik ken.',
    mis: 'Daar kom ik niet over de weg. Kies een andere plek.', rijdt: 'Typen kan als je stilstaat. Tik op de kaart, of stop even.',
    zoek: 'Zoek een naam of adres, of tik op de kaart.', gezegd: 'Je gaat eerst naar je tussenstop.', weg: 'Je tussenstop is weg.', net: 'Ik haal de wegenkaart op...', netMis: 'De wegenkaart is nu niet te laden. Probeer het zo nog eens.' };
  function tussenKan() { return !!(RIT && RIT.loopt && !RIT.trekker && (RIT.vast || (RIT.maat && RIT.wijzer && RIT.wijzer.zelfde && RIT.benen))); }
  // een tussenstop waar je nog niet was
  function tussenOud() { return RIT && !RIT.gehad[TUSSEN_ID] ? RIT.sm.filter(function (x) { return x.id === TUSSEN_ID; })[0] || null : null; }
  // Waar je de route weer oppakt: het eind van het stuk waar je op bent. Is dat een oude tussenstop, dan het eind van het stuk erna.
  function tussenVerder() {
    var oud = tussenOud(), doelM = A.doelVan(RIT.benen, RIT.voortgang, 50);
    if (oud && doelM != null && Math.abs(doelM - oud.meter) < 1) doelM = A.doelVan(RIT.benen, oud.meter + 1, 0);
    if (doelM == null) doelM = RIT.cum[RIT.cum.length - 1];
    var i = 0;
    while (i < RIT.cum.length - 1 && RIT.cum[i] < doelM - 0.5) i++;
    return { doelM: doelM, punt: RIT.lijn[i] };
  }
  // 678/615: op een VASTE route rekenen we de route zelf nooit opnieuw uit. Je gaat er even af, over de weg naar je stop, en komt op dezelfde plek terug: nu, of
  // verderop waar de route er het dichtst langs komt. De wegenkaart daarvoor komt pas als je dit scherm opent.
  function vastNet() {
    var r = RIT, h = RIT.hier, T = window.Trekkerroute, lopen = RIT.vervoer === 'wandelen'; if (!h || (TUSSEN.wijzer && TUSSEN.wijzerVan === r && K.afstandM(TUSSEN.wijzerBij, h) < 2000)) return;
    var klaar = function (net) { if (RIT !== r) return; TUSSEN.wijzer = M.reiswijzer(T, net, r.vervoer); TUSSEN.wijzerVan = r; TUSSEN.wijzerBij = { lat: h.lat, lon: h.lon }; if (!$('#tussen').hidden) tussenStand(); };
    var groot = function () { return groteNet().then(function (n) { klaar(lopen ? M.uitsnede(n, h, 6) : n); }); };   // fiets en auto: heel Friesland, want je stop mag verderop liggen
    (lopen ? laad().then(function (d) { if (!LT.dekt(d.loop, h)) return groot(); return loopNet([h], 4).then(function (n) { klaar(R.metEigen(n, eigenPaden)); }); }) : groot()).catch(function () { TUSSEN.netMis = true; if (!$('#tussen').hidden) tussenStand(); });
  }
  function vastBasis() { return tussenOud() && RIT.voorStop ? Object.assign({}, RIT.voorStop, { voortgang: Math.min(RIT.voortgang, RIT.voorStop.m) }) : RIT; }
  function vastReken(q) {
    if (!TUSSEN.wijzer || TUSSEN.wijzerVan !== RIT) return { fout: TUSSEN.netMis ? TUSSEN_ZIN.netMis : TUSSEN_ZIN.net };
    var b = vastBasis(), vt = b.voortgang, eind = b.cum[b.cum.length - 1], beste = null, mis = TUSSEN_ZIN.mis;
    [vt, R.dichtst(b, q, vt, eind).meter].forEach(function (m) {
      var i = 0; while (i < b.cum.length - 2 && b.cum[i + 1] <= m) i++;
      var f = (m - b.cum[i]) / Math.max(1, b.cum[i + 1] - b.cum[i]), p = { lat: b.lijn[i].lat + (b.lijn[i + 1].lat - b.lijn[i].lat) * f, lon: b.lijn[i].lon + (b.lijn[i + 1].lon - b.lijn[i].lon) * f };
      var h = M.metPlekken(TUSSEN.wijzer, [p, q]); if (!h) return; if (h.geweigerd != null) { mis = h.geweigerd ? TUSSEN_ZIN.ver : mis; return; }
      var heen = h.wijzer.opnieuw(h.punten[0], h.punten[1]), terug = heen && h.wijzer.opnieuw(h.punten[1], h.punten[0]); if (!terug) return;
      var via = M.viaStop(h.wijzer, RIT.vervoer, h.punten[0], h.punten[1], h.punten[0]), t = { naam: q.naam || '', punt: h.punten[1], wijzer: h.wijzer, via: via, heen: heen, terug: terug, m: m, vast: true, omM: via.meters, omMin: via.minuten, verM: m - vt + via.stopM };
      if (!beste || t.omM + 0.25 * t.verM < beste.omM + 0.25 * beste.verM - 1) beste = t;
    });
    return beste || { fout: mis };
  }
  function vastJa(t) {
    var b = vastBasis(), oud = tussenOud() && RIT.voorStop, T = window.Trekkerroute;
    var voor = oud ? RIT.voorStop : { lijn: RIT.lijn, cum: RIT.cum, sm: RIT.sm.slice(), afslagen: RIT.afslagen, stops: RIT.stops.slice(), gezegdAf: RIT.gezegdAf }; voor.m = t.m;
    var n = A.uitstap(voor, t.m, t.heen.lijn, t.terug.lijn, A.vanBenen(T, t.wijzer.graf, [{ randen: t.heen.randen, beginM: 0 }, { randen: t.terug.randen, beginM: t.via.stopM }]));
    RIT.voortgang = b.voortgang; tussenUitRit(); RIT.voorStop = voor;
    RIT.stops = voor.stops.concat([{ id: TUSSEN_ID, naam: t.naam || 'Tussenstop', adres: t.naam && 'een plek die je zelf koos', lat: t.punt.lat, lon: t.punt.lon, themas: [], verhalen: [], eigen: true, tussen: true, altijd: true }]);
    n.sm = n.sm.concat([{ id: TUSSEN_ID, meter: n.stopM, naastLijn: 0 }]).sort(function (x, y) { return x.meter - y.meter; }); RIT.tussen = { lat: t.punt.lat, lon: t.punt.lon };
    var straks = t.m - b.voortgang > 60, zin = straks ? 'Je tussenstop komt straks. Volg eerst de route.' : TUSSEN_ZIN.gezegd;
    zegAfslag(zin + (tussenLaat(t) ? ' ' + tussenLaat(t) : '')); vastLijn(n, zin + ' ' + tussenOm(t) + ' Daarna gaat je route verder.');
  }
  // De lijn van een vaste route met (of weer zonder) een uitstapje. Hoe ver je bent blijft staan.
  function vastLijn(n, zin) {
    terugWeg(); RIT.terugMis = '';
    if (RIT.kaart) RIT.kaart.remove(); if (RIT.terugLijn) RIT.terugLijn = null;
    RIT.lijn = n.lijn; RIT.cum = n.cum; RIT.sm = n.sm; RIT.afslagen = n.afslagen; RIT.gezegdAf = {}; RIT.kaart = null; RIT.ik = null; RIT.laatste = null; RIT.goedT = 0; RIT.sprong = 0;
    RIT.stops = n.sm.map(function (x) { return RIT.stops.filter(function (s) { return s.id === x.id; })[0]; });
    $('#ritUitleg').textContent = zin; $('#ritUitleg').hidden = false; maatLijst(); tekenKaart();
    ritPlek({ lat: RIT.hier.lat, lon: RIT.hier.lon });
  }
  // 678/690: het net om je heen is maar een paar kilometer. Kies je een stop daarbuiten, dan halen we een groter net (te voet: de vakken langs de rechte lijn
  // erheen) en rekent dezelfde rekenroute opnieuw. Op een vaste route kun je er dan gewoon heen. In een uitgerekende rit niet (die hangt aan haar eigen net):
  // dan zeggen we eerlijk hoe ver het heen en terug is.
  var TUSSEN_BEREIK_M = 3000, TUSSEN_LOOP_MAX_M = 25000;
  function ruimNet(q) {
    if (RIT.vervoer !== 'wandelen') return groteNet();
    var h = RIT.hier;
    return laad().then(function (d) {
      if (!LT.dekt(d.loop, h) || !LT.dekt(d.loop, q)) return groteNet();
      var n = Math.max(1, Math.ceil(K.afstandM(h, q) / TUSSEN_BEREIK_M)), punten = [], i;
      for (i = 0; i <= n; i++) punten.push({ lat: h.lat + (q.lat - h.lat) * i / n, lon: h.lon + (q.lon - h.lon) * i / n });
      return loopNet(punten, TUSSEN_BEREIK_M / 1000).then(function (net) { return R.metEigen(net, eigenPaden); });
    });
  }
  function tussenRuim(q, t) {
    var d = K.afstandM(RIT.hier, q), rit = RIT;
    if (d <= TUSSEN_BEREIK_M) return t;
    if (rit.vervoer === 'wandelen' && d > TUSSEN_LOOP_MAX_M) return { fout: 'Dat is te ver om te lopen: in een rechte lijn al ' + Math.floor(d / 1000) + ' kilometer.' };
    var s = q.lat + ' ' + q.lon, g = TUSSEN.ruim;
    if (!g || g.s !== s || g.rit !== rit) {
      g = TUSSEN.ruim = { s: s, rit: rit };
      var verder = function () { if (RIT !== rit || TUSSEN.ruim !== g || !TUSSEN.punt || $('#tussen').hidden) return; tussenStand(); tussenTeken(!!TUSSEN.punt.naam); };
      ruimNet(q).then(function (net) {
        if (RIT !== rit || TUSSEN.ruim !== g) return;
        g.wijzer = M.reiswijzer(window.Trekkerroute, net, rit.vervoer);
        if (rit.vast) { TUSSEN.wijzer = g.wijzer; TUSSEN.wijzerVan = rit; TUSSEN.wijzerBij = { lat: rit.hier.lat, lon: rit.hier.lon }; }
        verder();
      }).catch(function () { g.mis = true; verder(); });
      return { fout: TUSSEN_ZIN.net };
    }
    if (g.mis) return { fout: TUSSEN_ZIN.netMis };
    if (!g.wijzer) return { fout: TUSSEN_ZIN.net };
    if (rit.vast) return t;   // al met het grote net gerekend: ligt het dan nog niet aan een weg, dan klopt de zin
    var h = M.metPlekken(g.wijzer, [{ lat: rit.hier.lat, lon: rit.hier.lon }, q]);
    var via = h && h.geweigerd == null && M.viaStop(h.wijzer, rit.vervoer, h.punten[0], h.punten[1], h.punten[0]);
    return via ? { fout: 'Die plek past niet in deze rit. Heen en terug is dat ongeveer ' + M.tijd(Math.max(1, Math.round(via.minuten))) + ' (' + M.km(via.meters) + ').' } : t;
  }
  // `ruim`: mag er een groter net bij? Alleen voor de plek die je zelf koos, niet voor de lijst met soorten plekken.
  function tussenReken(q, ruim) {
    var t = tussenKort(q);
    if (!ruim || !RIT || !RIT.hier || !tussenKan()) return t;
    // Ligt de plek binnen wat we al geladen hebben en is daar geen weg, dan klopt de zin: dan halen we niets extra's op.
    var w = RIT.vast ? TUSSEN.wijzer : RIT.wijzer;
    var buiten = t.fout === TUSSEN_ZIN.ver && !!w && !binnenNet(w.net, q), omweg = t.fout === TUSSEN_ZIN.mis && RIT.vervoer === 'wandelen';   // te voet kan de weg buiten het geladen stuk om lopen
    return buiten || omweg || (TUSSEN.ruim && TUSSEN.ruim.s === q.lat + ' ' + q.lon && t.fout) ? tussenRuim(q, t) : t;
  }
  var NETRAND = new WeakMap();
  function binnenNet(net, q) {
    var r = NETRAND.get(net.knopen), k = net.knopen, i;
    if (!r) {
      r = [Infinity, -Infinity, Infinity, -Infinity];
      for (i = 0; i < k.x.length; i++) { if (k.x[i] < r[0]) r[0] = k.x[i]; if (k.x[i] > r[1]) r[1] = k.x[i]; if (k.y[i] < r[2]) r[2] = k.y[i]; if (k.y[i] > r[3]) r[3] = k.y[i]; }
      NETRAND.set(net.knopen, r);
    }
    var x = q.lon * 1e5, y = q.lat * 1e5; return x >= r[0] && x <= r[1] && y >= r[2] && y <= r[3];
  }
  function tussenKort(q) {
    if (!tussenKan()) return { fout: TUSSEN_ZIN.mis };
    if (!RIT.hier) return { fout: TUSSEN_ZIN.wacht };
    if (RIT.vast) return vastReken(q);
    var h = M.metPlekken(RIT.wijzer, [{ lat: RIT.hier.lat, lon: RIT.hier.lon }, q]);
    if (!h) return { fout: TUSSEN_ZIN.mis };
    if (h.geweigerd != null) return { fout: h.geweigerd === 0 ? TUSSEN_ZIN.hierVer : TUSSEN_ZIN.ver };
    if (RIT.lus) {   // 678/612: een rondje blijft heel
      var l = R.lusStop(h.wijzer, { lijn: RIT.lijn, cum: RIT.cum, benen: h.benen(RIT.benen), voortgang: RIT.voortgang }, RIT.vervoer, h.punten[0], h.punten[1]);
      return l ? { naam: q.naam || '', punt: h.punten[1], wijzer: h.wijzer, benen: l.benen, via: l.via, doelM: l.doelM, omM: l.omM, verM: l.verM, omMin: l.via.meters > 0 ? l.omM * l.via.minuten / l.via.meters : 0 } : { fout: TUSSEN_ZIN.mis };
    }
    var v = tussenVerder(), via = M.viaStop(h.wijzer, RIT.vervoer, h.punten[0], h.punten[1], v.punt);
    if (!via) return { fout: TUSSEN_ZIN.mis };
    var rest = Math.max(0, v.doelM - RIT.voortgang), omM = Math.max(0, via.meters - rest);
    return { naam: q.naam || '', punt: h.punten[1], wijzer: h.wijzer, benen: h.benen(RIT.benen), via: via, doelM: v.doelM, omM: omM, verM: via.stopM, omMin: via.meters > 0 ? omM * via.minuten / via.meters : 0 };
  }
  function tussenOm(t) {
    var z = t.omM < OP_JE_WEG_M ? 'Dat ligt op je weg.' : 'Dat is ongeveer ' + M.tijd(Math.max(1, Math.round(t.omMin))) + ' om (' + M.km(t.omM) + ').';
    if (M.teVer(RIT.vervoer, t.omM)) z += RIT.vervoer === 'wandelen' ? ' Dat is ver om te lopen.' : ' Dat is ver om te fietsen.';
    if (t.punt.meter >= VAN_WEG_ZEG_M) z += ' De lijn komt tot ongeveer ' + Math.round(t.punt.meter / 10) * 10 + ' meter van die plek.';
    if (tussenLaat(t)) z += ' ' + tussenLaat(t);
    return z;
  }
  // 678/861: ligt je tussenstop achter je, dan kom je er soms pas een heel eind verder (bij een rondje aan het eind). Dat zeggen we erbij.
  function tussenLaat(t) {
    var recht = RIT && RIT.hier && t.punt ? K.afstandM(RIT.hier, t.punt) : 0;
    if (!(t.verM - recht > 1500 && t.verM > 2 * recht)) return '';
    var min = Math.round(t.verM / A.SNELHEID[RIT.vervoer || rijdtAls()] / 60);
    return 'Je komt daar pas later: over ' + M.km(t.verM) + (min > 0 ? ', na ongeveer ' + M.tijd(min) : '') + '.';
  }
  function tussenSlot() {
    var rijdt = !!(RIT && RIT.hier && RIT.hier.snelheid > TYP_STIL_MS), veld = $('#tussenZoek');
    veld.disabled = rijdt; $('[data-knop="tussenZoekt"]').disabled = rijdt; var mk = $('[data-mic="tussenZoek"]'); if (mk) mk.disabled = rijdt;
    $('#tussenUitleg').textContent = rijdt ? TUSSEN_ZIN.rijdt : TUSSEN_ZIN.zoek;
    if (rijdt && document.activeElement === veld) veld.blur();
    if (rijdt && $('#tussenUit .raad')) $('#tussenUit').textContent = '';
  }
  function tussenStand() {
    var q = TUSSEN.punt, t = q ? tussenReken(q, true) : null;
    TUSSEN.voorstel = t && !t.fout ? t : null;
    $('#tussenStand').textContent = !q ? (RIT && RIT.hier ? TUSSEN_ZIN.leeg : TUSSEN_ZIN.wacht) : t.fout ? t.fout : (q.naam ? q.naam + '. ' : '') + tussenOm(t);
    $('[data-knop="tussenJa"]').disabled = !TUSSEN.voorstel;
  }
  function tussenKies(q) {
    TUSSEN.punt = q; if (TUSSEN.ruim && TUSSEN.ruim.mis) TUSSEN.ruim = null;   // nog eens kiezen = nog eens proberen
    if (TUSSEN.kaart) {
      if (TUSSEN.stip) TUSSEN.stip.remove();
      TUSSEN.stip = window.L.marker([q.lat, q.lon], { icon: window.L.divIcon({ className: 'viaPunt nieuw', html: '<span><b>+</b></span>', iconSize: [36, 36], iconAnchor: [18, 18] }), keyboard: false }).addTo(TUSSEN.kaart);
      if (q.naam) TUSSEN.kaart.setView([q.lat, q.lon], Math.max(TUSSEN.kaart.getZoom(), 14), { animate: false });
    }
    tussenStand(); tussenTeken(!!q.naam);
  }
  // 678/626: het stuk om zie je op het kaartje, als een streeplijn over de blauwe route. Koos je uit de lijst, dan gaan de andere knoppen opzij: dan is er
  // ruimte voor de kaart. Na een tik op de kaart zelf blijft alles staan waar het stond.
  function tussenTeken(ruim) {
    var t = TUSSEN.voorstel, l = t && (t.heen ? t.heen.lijn.concat(t.terug.lijn) : t.via && t.via.lijn);
    if (TUSSEN.stuk) { TUSSEN.stuk.remove(); TUSSEN.stuk = null; }
    $('#tussen').classList.toggle('gekozen', !!(l && ruim));
    if (!TUSSEN.kaart || !l || l.length < 2) return;
    TUSSEN.stuk = window.L.polyline(l.map(function (p) { return [p.lat, p.lon]; }), { color: 'var(--inkt)', weight: 7, opacity: 1, dashArray: '4 12' }).addTo(TUSSEN.kaart);
    if (!ruim) return;
    TUSSEN.kaart.invalidateSize(false); TUSSEN.kaart.fitBounds(TUSSEN.stuk.getBounds(), { padding: [28, 28], maxZoom: 16, animate: false }); window.scrollTo(0, 0);
  }
  function tussenOpen() {
    if (!tussenKan()) return;
    if (!$('#ritMeer').hidden) meerWissel();
    $('#rit').hidden = true; $('#tussen').hidden = false; window.scrollTo(0, 0);
    TUSSEN.punt = null; TUSSEN.voorstel = null; TUSSEN.stip = null; TUSSEN.stuk = null; $('#tussen').classList.remove('gekozen');
    $('#tussenUit').textContent = ''; $('#tussenZoek').value = '';
    var oud = tussenOud();
    $('[data-knop="tussenWeg"]').hidden = !oud;
    $('#tussenAl').hidden = !oud;
    TUSSEN.netMis = false; TUSSEN.ruim = null; if (RIT.vast) vastNet();
    tussenSlot(); tussenStand();
    if (!window.L) { geenKaart($('#tussenKaart')); return; }
    $('#tussenKaart').hidden = false;
    var L = window.L, m = RIT.hier || RIT.lijn[0], k = L.map('tussenKaart', { zoomSnap: 0.5 });
    kaartGrond(k, '© OpenStreetMap-bijdragers'); laagOp(k);
    k.attributionControl.setPrefix(false);
    k.setView([m.lat, m.lon], 14);
    L.polyline(RIT.lijn.map(function (p) { return [p.lat, p.lon]; }), { color: 'var(--blauw)', weight: 4, opacity: 1 }).addTo(k);
    if (RIT.hier) L.circleMarker([m.lat, m.lon], { radius: 10, color: '#fff', weight: 3, fillColor: '#1A73E8', fillOpacity: 1 }).bindTooltip('Hier ben je').addTo(k);
    k.on('click', function (e) { tussenKies({ naam: '', lat: Math.round(e.latlng.lat * 1e5) / 1e5, lon: Math.round(e.latlng.lng * 1e5) / 1e5 }); });
    TUSSEN.kaart = k;
    k.invalidateSize(false);
  }
  function tussenDicht() {
    if (TUSSEN.kaart) { TUSSEN.kaart.remove(); TUSSEN.kaart = null; }
    TUSSEN.punt = null; TUSSEN.voorstel = null; TUSSEN.stip = null;
    $('#tussen').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
    if (RIT && RIT.kaart) RIT.kaart.invalidateSize(false);
  }
  // 678/606: een soort plek (toilet, eten, tanken ...) op een eigen scherm met een vraag. De lijst hoort bij de app; je plek gaat nergens heen.
  var VZ = window.LRVoorziening, soortLijst = null, SOORT = { nr: 0, open: false };
  function soortData() { return soortLijst ? Promise.resolve(soortLijst) : haal('voorzieningen.json').then(function (d) { return (soortLijst = d); }); }
  function soortenOpen() {
    if (!tussenKan()) return;
    $('#tussen').hidden = true; $('#soorten').hidden = false; window.scrollTo(0, 0); soortenToon();
  }
  function soortenToon() {
    var k = $('#soortenKnoppen'); SOORT.nr++; SOORT.open = false; k.hidden = false; k.textContent = ''; $('#soortenKop').textContent = 'Wat zoek je?'; $('#soortenUit').textContent = ''; $('#soortenBron').hidden = true;
    VZ.voor(RIT.vervoer).forEach(function (s) { var b = el('button', s.naam, { type: 'button', 'data-soort': s.id }); b.addEventListener('click', function () { soortZoek(s); }); k.appendChild(b); });
  }
  // Drie plekken die het minst om zijn. Eerst een gok op de kaart, dan per plek de echte weg uitrekenen: alleen wat je echt kunt bereiken komt in de lijst.
  function soortZoek(s) {
    var nr = ++SOORT.nr, uit = $('#soortenUit'); SOORT.open = true;
    $('#soortenKnoppen').hidden = true; $('#soortenKop').textContent = s.naam; $('#soortenBron').hidden = false;
    if (!RIT || !RIT.hier) { uit.textContent = TUSSEN_ZIN.wacht; return; }
    uit.textContent = 'Zoeken...';
    soortData().then(function (d) {
      setTimeout(function () {   // eerst "Zoeken..." tonen, dan rekenen
        if (nr !== SOORT.nr || !tussenKan() || $('#soorten').hidden) return;
        var v = RIT.vast ? { doelM: RIT.voortgang + 15000 } : tussenVerder(), weg = RIT.lijn.filter(function (p, j) { return RIT.cum[j] >= RIT.voortgang && RIT.cum[j] <= v.doelM; });
        if (weg.length < 2) weg = RIT.lijn.slice(-2);
        var l = VZ.kies(d, s.id, RIT.hier, weg, RIT.vervoer), klaar = [];
        l.forEach(function (p) { var t = tussenReken(p); if (!t.fout) klaar.push({ p: p, t: t, omMin: t.omMin, stopM: t.verM, stopMin: t.via.meters > 0 ? t.via.minuten * t.verM / t.via.meters : 0 }); });
        klaar = VZ.top(klaar).sort(function (a, b) { return a.stopM - b.stopM; }); uit.textContent = '';   // de beste paar, met de dichtstbij bovenaan
        if (!klaar.length) uit.textContent = s.geen;
        klaar.forEach(function (x) {
          var b = el('button', null, { type: 'button' }), n = el('span', x.p.naam || s.naam); if (x.p.naam) n.setAttribute('data-eigen', ''); b.appendChild(n);
          b.appendChild(el('span', K.afstandTekst(x.stopM) + ' van waar je nu bent', { class: 'klein ver' }));
          b.appendChild(el('span', x.t.omM < OP_JE_WEG_M ? 'Op je weg.' : M.tijd(Math.max(1, Math.round(x.omMin))) + ' om.', { class: 'klein ver' }));
          if (x.p.klanten) b.appendChild(el('span', 'Alleen voor klanten.', { class: 'klein ver' }));
          b.addEventListener('click', function () { soortenDicht(); tussenKies({ naam: x.p.naam || s.naam, lat: x.p.lat, lon: x.p.lon }); });
          uit.appendChild(b);
        });
        if (s.id === 'aed') uit.insertBefore(el('p', 'Is er nood? Bel eerst 112.', { class: 'nood' }), uit.firstChild);
      }, 30);
    }, function () { if (nr === SOORT.nr) uit.textContent = 'De lijst met plekken laden lukte niet.'; });
  }
  function soortenDicht() { SOORT.nr++; SOORT.open = false; $('#soorten').hidden = true; $('#tussen').hidden = false; window.scrollTo(0, 0); if (TUSSEN.kaart) TUSSEN.kaart.invalidateSize(false); }
  function soortenTerug() { if (SOORT.open) soortenToon(); else soortenDicht(); }
  function tussenZoekt() {
    var veld = $('#tussenZoek'), s = veld.disabled || !RIT ? null : VZ.soortVan(veld.value, RIT.vervoer);
    if (s) { veld.value = ''; $('#tussenUit').textContent = ''; soortenOpen(); soortZoek(s); return; }   // "toilet" typen of inspreken mag ook
    if (!veld.disabled) zoekVeld('tussenZoek');
  }
  // De oude tussenstop (als je er nog niet was) gaat uit de rit; de lijn zelf vervangt `nieuweLijn` daarna.
  function tussenUitRit() {
    RIT.stops = RIT.stops.filter(function (s) { return s.id !== TUSSEN_ID; });
    RIT.sm = RIT.sm.filter(function (x) { return x.id !== TUSSEN_ID; });
    delete RIT.gehad[TUSSEN_ID]; RIT.tussen = null;
  }
  function nietMeer(n) { return RIT.stops.filter(function (s) { return !RIT.gehad[s.id] && !n.sm.some(function (x) { return x.id === s.id; }); }); }
  function tussenJa() {
    // opnieuw rekenen op het moment van de tik: je bent intussen verder, en er kan een nieuwe route zijn gekomen
    var q = TUSSEN.punt, t = q && tussenKan() ? tussenReken(q, true) : null;
    if (!t) return;
    if (t.fout) { TUSSEN.voorstel = null; $('#tussenStand').textContent = t.fout; $('[data-knop="tussenJa"]').disabled = true; return; }
    tussenDicht(); if (t.vast) { vastJa(t); return; }
    var voor = !tussenOud() && RIT.lus ? { lijn: RIT.lijn, cum: RIT.cum, sm: RIT.sm.slice(), benen: RIT.benen, stukken: RIT.maat.stukken, wijzer: RIT.wijzer, stops: RIT.stops.slice(), voortgang: RIT.voortgang } : RIT.voorStop;
    tussenUitRit(); RIT.voorStop = voor;
    RIT.wijzer = t.wijzer; RIT.benen = t.benen;
    var n = A.omleiden(RIT, t.via, t.doelM, RIT.stops, RIT.gehad), weg = nietMeer(n);
    RIT.stops.push({ id: TUSSEN_ID, naam: t.naam || 'Tussenstop', adres: t.naam && 'een plek die je zelf koos', lat: t.punt.lat, lon: t.punt.lon, themas: [], verhalen: [], eigen: true, tussen: true, altijd: true });
    n.sm.push({ id: TUSSEN_ID, meter: t.via.stopM, naastLijn: 0 });
    n.sm.sort(function (a, b) { return a.meter - b.meter; });
    RIT.tussen = { lat: t.punt.lat, lon: t.punt.lon };
    zegAfslag(TUSSEN_ZIN.gezegd + (tussenLaat(t) ? ' ' + tussenLaat(t) : ''));
    nieuweLijn(n, TUSSEN_ZIN.gezegd + ' ' + tussenOm(t) + ' Daarna gaat je route verder.', weg);
    ritPlek({ lat: RIT.hier.lat, lon: RIT.hier.lon });   // meteen kijken waar je op de nieuwe lijn bent
  }
  function tussenWeg() {
    if (!tussenOud() || !tussenKan() || !RIT.hier) return;
    if (RIT.vast) { var f = RIT.voorStop, vt = Math.min(RIT.voortgang, f.m); tussenDicht(); tussenUitRit(); RIT.voorStop = null; RIT.stops = f.stops; RIT.voortgang = vt; zegAfslag(TUSSEN_ZIN.weg); vastLijn(f, TUSSEN_ZIN.weg); return; }
    var o = RIT.voorStop, bij = o && K.opLijn(o.lijn, o.cum, RIT.hier, o.voortgang);
    if (o && bij.afstand <= 40) {   // 678/612: je bent nog op je oude rondje: dan komt dat gewoon terug
      tussenDicht(); tussenUitRit(); RIT.voorStop = null; RIT.wijzer = o.wijzer; RIT.stops = o.stops;
      zegAfslag(TUSSEN_ZIN.weg); nieuweLijn({ lijn: o.lijn, cum: o.cum, sm: o.sm, benen: o.benen, stukken: o.stukken }, TUSSEN_ZIN.weg + ' Dit is je route vanaf waar je bent.', []); RIT.voortgang = bij.meter;
      ritPlek({ lat: RIT.hier.lat, lon: RIT.hier.lon }); return;
    }
    var h = M.metPlekken(RIT.wijzer, [{ lat: RIT.hier.lat, lon: RIT.hier.lon }]);
    if (!h || h.geweigerd != null) { $('#tussenStand').textContent = TUSSEN_ZIN.hierVer; return; }
    var v = tussenVerder(), been = h.wijzer.opnieuw(h.punten[0], v.punt);
    if (!been) { $('#tussenStand').textContent = TUSSEN_ZIN.mis; return; }
    tussenDicht(); tussenUitRit();
    RIT.wijzer = h.wijzer; RIT.benen = h.benen(RIT.benen);
    var n = A.omleiden(RIT, been, v.doelM, RIT.stops, RIT.gehad), weg = nietMeer(n);
    zegAfslag(TUSSEN_ZIN.weg);
    nieuweLijn(n, TUSSEN_ZIN.weg + ' Dit is je route vanaf waar je bent.', weg);
    ritPlek({ lat: RIT.hier.lat, lon: RIT.hier.lon });
  }
  var STEM = { audio: null, url: null, beurt: 0, bezig: false, bron: null, afslagTot: 0, verhaal: null, uiting: null, hervat: 0, houd: null, perS: 13, rij: [], wekker: 0 };
  var VAST_WACHT_MS = window.__lrVastWachtMs || 4000;
  function stil() {
    // 678/562: een afslag die nu gezegd wordt praat uit; wat hierna komt sluit achteraan. Behalve als er achter die afslag nog
    // een stuk verhaal in de rij staat (678/565): dat kan er niet los uit, dus dan gaat alles weg.
    var laat = afslagKlinkt() && !STEM.verhaal;
    STEM.beurt++; STEM.bezig = false; STEM.bron = null; STEM.verhaal = null; STEM.uiting = null; STEM.houd = null;
    if (STEM.audio) { try { STEM.audio.pause(); } catch (e) { /* stond al stil */ } STEM.audio.removeAttribute('src'); }
    if (STEM.url) { URL.revokeObjectURL(STEM.url); STEM.url = null; }
    if (window.speechSynthesis && !laat) { window.speechSynthesis.cancel(); stemWekkersWeg(); }
  }
  function klinkt() { return STEM.bezig || !!(window.speechSynthesis && window.speechSynthesis.speaking); }
  // `verhaal` = { sleutel, tekst, vol, basis }: dit is (een stuk van) een verhaal; we onthouden waar de stem is, zodat het na
  // een afslag verder kan. `vol` is de hele gesproken tekst, `basis` het teken waar dit stuk begint.
  function telefoonStem(tekst, verhaal, nogEens) {
    var gevraagd = tekst;
    if (ZEG.bezig) zegAf('Er kwam iets tussen. Tik nog eens.');   // een afslag gaat voor: dan luisteren we niet meer
    STEM.bron = 'telefoon';
    if (!window.speechSynthesis) { stemMis(); return; }
    // Een verhaal klinkt in de taal waarin het geschreven is, een zin van de app in de gekozen taal. Een plaatsnaam klinkt het best in het
    // Nederlands; heeft dit toestel geen Nederlandse stem, dan zegt de gekozen taal hem.
    var alle = alleStemmen(), nl = TL.zin(tekst), taal = TL.taal();
    if (verhaal && !verhaal.naam) taal = TEKSTTAAL[verhaal.tekst] || 'nl';
    else { if (verhaal && nl === tekst && I.stemmen(alle, 'nl').length) taal = 'nl'; tekst = nl; }
    var u = new SpeechSynthesisUtterance(tekst), kies = I.kiesStem(alle, taal, lees(stemSleutel(taal)));
    u.lang = window.LRTaal.een(taal).stem; u.rate = tempoNu();
    if (kies) { try { u.voice = kies; u.lang = kies.lang; } catch (e) { /* een stem die de browser weigert: dan kiest de telefoon */ } }
    if (verhaal) {
      verhaal.deel = tekst; verhaal.begin = null; verhaal.teken = null;
      if (verhaal.vervolg) u.lrVervolg = true;   // voor wie meeluistert (de toetsen): dit is geen nieuw verhaal, het gaat verder
      STEM.verhaal = verhaal; STEM.uiting = u;
      u.onstart = function () { if (STEM.uiting === u) { verhaal.begin = Date.now(); STEM.bron = 'telefoon'; echtGehoord(verhaal.sleutel); } };
      u.onboundary = function (e) { if (STEM.uiting === u && e && typeof e.charIndex === 'number') { verhaal.teken = e.charIndex; verhaal.tekenTijd = Date.now(); } };
      u.onend = function () {
        if (STEM.uiting !== u) return;
        if (verhaal.naam && RIT && RIT.naamGezegd) RIT.naamGezegd[verhaal.naam] = 1;
        // hoe snel deze stem echt praat (tekens per tel op gewoon tempo): daarmee schatten we waar hij is als hij dat niet meldt
        var s = verhaal.begin ? (Date.now() - verhaal.begin) / 1000 : 0;
        if (s > 5 && tekst.length > 80) STEM.perS = Math.max(8, Math.min(25, tekst.length / s / u.rate));
        STEM.verhaal = null; STEM.uiting = null;
      };
    }
    stemMeet(u);
    stemWacht(u, { gevraagd: gevraagd, verhaal: verhaal, nogEens: !!nogEens });
    window.speechSynthesis.speak(u);
  }
  // 678/703: DE STEM-WACHTER. Een telefoonstem kan stilvallen zonder iets te zeggen: hij begint niet, geeft een fout of blijft hangen.
  // Dan eerst een keer opnieuw, en lukt dat ook niet: grote tekst en twee piepen (die lopen langs een ander geluidspad).
  // 678/728: de zinnen die nog niet uit zijn staan in STEM.rij, op volgorde. Alleen de eerste wordt bewaakt: wat erachter
  // staat wacht gewoon zijn beurt af, en bij een nieuwe poging gaat het mee.
  var STEM_WACHT_MS = window.__lrStemWachtMs || 5000;
  function stemWekkersWeg() { clearTimeout(STEM.wekker); STEM.wekker = 0; STEM.rij = []; }
  function stemMis() { var v = $('#stemMis'); if (!v.hidden) return; v.hidden = false; piep(true); }
  function stemMisWeg() { $('#stemMis').hidden = true; }
  function stemKijk(ms) { clearTimeout(STEM.wekker); STEM.wekker = STEM.rij.length ? setTimeout(stemCheck, ms) : 0; }
  function stemVolgt() {   // de volgende is aan de beurt
    var z = STEM.rij[0]; if (z) { z.vanaf = Date.now(); z.begon = false; }
    stemKijk(STEM_WACHT_MS);
  }
  // deze zin is uit; wat er nog voor stond dus ook
  function stemKlaar(z) { var i = STEM.rij.indexOf(z); if (i < 0) return; STEM.rij.splice(0, i + 1); stemVolgt(); }
  // de eerste van de rij is begonnen: of hij meldt het zelf, of de telefoon zegt dat hij praat
  function stemBegon(z) {
    var i = STEM.rij.indexOf(z); if (i < 0) return;
    if (i > 0) { STEM.rij.splice(0, i); z.vanaf = Date.now(); }
    z.begon = true; stemMisWeg(); stemKijk(z.duur);
  }
  function stemCheck() {
    var z = STEM.rij[0], s = window.speechSynthesis; if (!z) return;
    // uit beeld zet de telefoon de stem zelf even stil. 678/728: dan geen wekker meer (batterij), pas kijken als je er weer bent
    if (document.visibilityState === 'hidden') { STEM.wekker = 0; return; }
    if (z.begon) { if (s.speaking) stemKapot(z); else stemKlaar(z); return; }
    if (!s.speaking) { stemKapot(z); return; }
    // 678/728: niet elke telefoon meldt dat hij begint: praat hij, dan is hij begonnen
    z.begon = true; stemMisWeg();
    if (z.verhaal && z.verhaal.begin == null) { z.verhaal.begin = z.vanaf; echtGehoord(z.verhaal.sleutel); }
    stemKijk(Math.max(0, z.vanaf + z.duur - Date.now()));
  }
  function stemKapot(z) {
    var i = STEM.rij.indexOf(z); if (i < 0) return;
    var rest = STEM.rij.slice(i + 1);
    stemWekkersWeg(); STEM.uiting = null; window.speechSynthesis.cancel();
    if (!z.nogEens) { z.nogEens = true; rest.unshift(z); }
    else { if (STEM.verhaal === z.verhaal) STEM.verhaal = null; stemMis(); }
    rest.forEach(function (x) { var bron = STEM.bron; telefoonStem(x.gevraagd, x.verhaal, x.nogEens); STEM.bron = bron; });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible' && STEM.rij.length && !STEM.wekker) stemKijk(STEM_WACHT_MS); });
  function stemWacht(u, z) {
    // zo lang mag deze zin hoogstens duren: ruim, want een trage stem is geen kapotte stem
    z.duur = STEM_WACHT_MS + String(u.text || '').length * 150 / (u.rate || 1);
    var start = u.onstart, eind = u.onend;
    u.onstart = function (e) { stemBegon(z); if (start) start.call(u, e); };
    u.onend = function (e) { if (STEM.rij.indexOf(z) >= 0) { stemMisWeg(); stemKlaar(z); } if (eind) eind.call(u, e); };
    u.onerror = function (e) {
      var i = STEM.rij.indexOf(z); if (i < 0) return;
      if (e && (e.error === 'interrupted' || e.error === 'canceled')) { STEM.rij.splice(i, 1); if (i === 0) stemVolgt(); }
      else stemKapot(z);
    };
    (STEM.rij = STEM.rij || []).push(z);
    if (STEM.rij.length === 1) stemVolgt();
  }
  // 678/634: hoe lang duurt het van "spreek" tot er geluid is? Alleen te meten als de stem vrij is: anders meet je de rij.
  var VERTRAAG = [];
  function stemMeet(u) {
    var s = window.speechSynthesis; if (s.speaking || s.pending) return;
    var t = Date.now(), oud = u.onstart;
    u.onstart = function (e) { if (t !== null) { VERTRAAG = O.metingErbij(VERTRAAG, Date.now() - t); t = null; } if (oud) oud.call(u, e); };
  }
  // `soort`: 'verhaal' (ook een plaatsnaam), 'afslag' of 'proef' (de proefzin van de trekker: die klinkt altijd)
  function zeg(tekst, soort) { if (!magKlinken(soort || 'verhaal')) return false; stil(); STEM.zegT = Date.now(); telefoonStem(tekst); return true; }
  function speel(sleutel, tekst) {
    var naAfslag = afslagKlinkt() ? STEM.afslagTot : 0;   // het vaste geluid begint pas als de afslag gezegd is
    stil();
    startVerhaal(sleutel, tekst, { naAfslag: naAfslag });
  }
  // opties: { naAfslag: tijdstip tot wanneer de afslag klinkt, vanafS: het vaste geluid begint op deze seconde, hervat: het
  // verhaal gaat verder na een afslag (678/565) }. Bij het vaste geluid weten we niet waar een zin begint: het gaat drie
  // seconden terug.
  function startVerhaal(sleutel, tekst, opties) {
    var naAfslag = (opties && opties.naAfslag) || 0, vanafS = (opties && opties.vanafS) || 0, eerst = opties && opties.hervat ? Date.now() + 500 : 0;
    // de vaste stem en zijn uitspraak-tekst zijn Nederlands: een vertaald verhaal leest de telefoon voor
    var plan = stemVoor(sleutel, tekst), beurt = STEM.beurt, gestart = false, opgegeven = false, wacht = null;
    var heel = function () { telefoonStem(plan.tekst, { sleutel: sleutel, tekst: tekst, vol: plan.tekst, basis: 0 }); };
    if (!plan.vast || !window.Audio || !window.fetch || eigenStem()) { heel(); return; }
    var v = { sleutel: sleutel, tekst: tekst, vast: true, gestart: false };
    var reserve = function () {
      if (gestart || opgegeven || beurt !== STEM.beurt) return;
      opgegeven = true; STEM.bezig = false; clearTimeout(wacht);
      // 678/641: stond de opname al klaar om te beginnen, dan mag hij er niet alsnog doorheen komen: nooit twee stemmen tegelijk
      if (STEM.audio && STEM.url) { try { STEM.audio.pause(); } catch (e) { /* stond al stil */ } STEM.audio.removeAttribute('src'); }
      heel();
    };
    wacht = setTimeout(reserve, VAST_WACHT_MS);
    STEM.bezig = true; STEM.bron = 'vast'; STEM.verhaal = v;
    fetch(plan.vast).then(function (r) { if (!r.ok) throw new Error('audio'); return r.blob(); }).then(function (b) {
      if (opgegeven || beurt !== STEM.beurt) return;
      var a = STEM.audio || (STEM.audio = new Audio());
      STEM.url = URL.createObjectURL(new Blob([b], { type: 'audio/mp4' }));
      a.onplaying = function () { if (beurt === STEM.beurt) { echtGehoord(sleutel); gestart = true; v.gestart = true; STEM.bron = 'vast'; clearTimeout(wacht); } };
      a.onended = function () { if (beurt === STEM.beurt) { STEM.bezig = false; if (STEM.verhaal === v) STEM.verhaal = null; } };
      a.onerror = function () { if (beurt !== STEM.beurt) return; if (gestart) STEM.bezig = false; else reserve(); };
      a.onloadedmetadata = function () { if (beurt === STEM.beurt && vanafS && a.currentTime < vanafS) { try { a.currentTime = vanafS; } catch (e) { /* dan vanaf het begin */ } } };
      a.src = STEM.url;
      a.defaultPlaybackRate = tempoNu(); a.playbackRate = tempoNu();   // de opgenomen stem op hetzelfde tempo
      var begin = function () {
        if (opgegeven || beurt !== STEM.beurt) return;
        // na een afslag: eerst even wachten tot de stem begonnen is, en dan tot hij klaar is
        if (naAfslag && Date.now() < naAfslag && (Date.now() < eerst || (window.speechSynthesis && window.speechSynthesis.speaking))) {
          // zolang we op de afslag wachten telt de wachttijd voor het bestand niet: anders leest de telefoon het hele verhaal
          // voor omdat de afslag een lange zin was
          clearTimeout(wacht); wacht = setTimeout(reserve, VAST_WACHT_MS + 300);
          setTimeout(begin, 300); return;
        }
        var p = a.play();
        if (p && p.catch) p.catch(reserve);
      };
      begin();
    }).catch(reserve);
  }
  function luister() { if (RIT && RIT.verhaal && RIT.verhaalVan) speel(sleutelVan(RIT.stop, RIT.verhaalVan), RIT.verhaal); }
  function ritTerug() { ritNaar(ritSluit()); }
  function ritSluit() {   // de rit stoppen; geeft terug waar je vandaan kwam, en wat je echt hoorde
    var n = { maat: RIT && RIT.maat, naar: RIT && RIT.terug, trek: RIT && RIT.trekker, was: RIT && RIT.loopt ? { duurMs: Date.now() - RIT.begon, plek: RIT.hier } : null, gehoord: RIT && RIT.loopt && RIT.echt ? RIT.echt.slice(-DUIM_MAX) : [] };
    stopRit(); $('#rit').hidden = true;
    return n;
  }
  function ritNaar(n) {
    var maat = n.maat, naar = n.naar, trek = n.trek;
    if (n.gehoord && n.gehoord.length) { var g = n.gehoord; n.gehoord = null; duimOpen(g, function () { ritNaar(n); }); return; }   // 678/621: eerst wat je van de verhalen vond
    if (n.was) haak('ritAf', n.was);
    if (trek) { $('#trekker').hidden = false; trOpen(); window.scrollTo(0, 0); return; }
    if (naar) naar();
    else if (maat) { $(maat.loop ? '#rondjes' : '#maat').hidden = false; window.scrollTo(0, 0); } else routes();
  }
  // ---- 678/621: na de rit: wat vond je van de verhalen die je ECHT hoorde (de stem is eraan begonnen)? Niets invullen mag.
  // "Niet mijn smaak" gebruikt de weg van een overgeslagen verhaal: het klinkt niet meer vanzelf, en de wisknop bij
  // Instellingen zet het terug. Alles blijft op dit toestel.
  var MOOI_SLEUTEL = 'lrnieuw_mooi', DUIM = { lijst: [], daarna: null }, DUIM_MAX = 8, mooi = leesJson(MOOI_SLEUTEL) || {};
  function echtGehoord(sleutel) {
    if (!RIT || !RIT.loopt || !RIT.namenVan || !RIT.namenVan[sleutel]) return;
    RIT.echt = RIT.echt || [];
    if (!RIT.echt.some(function (x) { return x.k === sleutel; })) RIT.echt.push({ k: sleutel, naam: RIT.namenVan[sleutel] });
  }
  // 678/629: twee verhalen per keer (met acht stonden er zestien knoppen). Heten er twee gelijk, dan staan de eerste woorden erbij.
  var DUIM_PER = 2;
  function duimBegin(k) {
    var t = ''; ((data && data.stops) || []).some(function (s) { return s.verhalen.some(function (v) { if (K.sleutelBij(s, v) !== k) return false; t = inTaal(v).tekst; return true; }); });
    return t ? t.split(' ').slice(0, 7).join(' ') + ' ...' : '';
  }
  function duimMeer() { DUIM.van = DUIM.van + DUIM_PER >= DUIM.lijst.length ? 0 : DUIM.van + DUIM_PER; duimToon(); window.scrollTo(0, 0); }
  function duimOpen(lijst, daarna) { DUIM.van = 0; DUIM.lijst = lijst; DUIM.daarna = daarna; naarScherm('#duim'); $('#duimZin').textContent = ''; duimToon(); }
  function duimToon() {
    var nog = DUIM.lijst.length - DUIM.van - DUIM_PER; $('[data-knop="duimMeer"]').hidden = DUIM.lijst.length <= DUIM_PER;
    $('[data-knop="duimMeer"]').textContent = nog > 0 ? 'Volgende verhalen (nog ' + nog + ')' : 'Terug naar het eerste verhaal';
    $('#duimLijst').replaceChildren.apply($('#duimLijst'), DUIM.lijst.map(function (x, i) {
      if (i < DUIM.van || i >= DUIM.van + DUIM_PER) return null;
      var vak = el('article', null, { class: 'duim' }), rij = el('div', null, { class: 'keuzes', role: 'group', 'aria-label': x.naam });
      vak.appendChild(el('h3', x.naam));
      if (DUIM.lijst.filter(function (y) { return y.naam === x.naam; }).length > 1 && duimBegin(x.k)) vak.appendChild(el('p', duimBegin(x.k), { class: 'klein', 'data-eigen': '' }));
      rij.appendChild(el('button', '♥ Mooi', { type: 'button', 'data-duim': 'mooi', 'data-i': String(i), 'aria-pressed': mooi[x.k] ? 'true' : 'false' }));
      rij.appendChild(el('button', '✕ Niet mijn smaak', { type: 'button', 'data-duim': 'niet', 'data-i': String(i), 'aria-pressed': over[x.k] ? 'true' : 'false' }));
      vak.appendChild(rij); return vak;
    }).filter(Boolean));
  }
  function duimKies(wat, i) {
    var x = DUIM.lijst[Number(i)]; if (!x) return;
    var aan = wat === 'mooi' ? !mooi[x.k] : !over[x.k];
    delete mooi[x.k]; delete over[x.k];
    if (aan) (wat === 'mooi' ? mooi : over)[x.k] = 1;
    bewaarJson(MOOI_SLEUTEL, mooi); bewaarJson(OVER_SLEUTEL, over);
    $('#duimZin').textContent = aan && wat === 'niet' ? 'Dit verhaal hoor je niet meer vanzelf. Terugzetten kan bij Instellingen.' : '';
    duimToon();
    var b = document.querySelector('#duim [data-duim="' + wat + '"][data-i="' + i + '"]'); if (b) b.focus();
  }
  function duimKlaar() { var f = DUIM.daarna; DUIM.daarna = null; $('#duim').hidden = true; window.scrollTo(0, 0); if (f) f(); }

  // ---- "Klopt dit niet?" -- vaste keuzes, geen tekstveld. De melding blijft op dit toestel (de proef heeft geen server) en
  // dat verhaal klinkt hier daarna niet meer. Bewaard als { "stop#nr": keuze }, zonder tijd en zonder plek van de bezoeker.
  var GEMELD_SLEUTEL = 'lrnieuw_gemeld', gemeld = {};
  try { gemeld = JSON.parse(localStorage.getItem(GEMELD_SLEUTEL)) || {}; } catch (e) { gemeld = {}; }
  function bewaarGemeld() { try { localStorage.setItem(GEMELD_SLEUTEL, JSON.stringify(gemeld)); } catch (e) { /* dan geldt het tot je de pagina sluit */ } }
  // 678/624: wie wil schrijft er een zin bij. Ook die blijft op het toestel, en hij gaat weg als je de melding intrekt. Typen kan alleen als je stilstaat.
  var ZIN_SLEUTEL = 'lrnieuw_gemeld_zin', gemeldZin = {};
  try { gemeldZin = JSON.parse(localStorage.getItem(ZIN_SLEUTEL)) || {}; } catch (e) { gemeldZin = {}; }
  function zinZet(k, t) { if (t) gemeldZin[k] = t; else delete gemeldZin[k]; try { localStorage.setItem(ZIN_SLEUTEL, JSON.stringify(gemeldZin)); } catch (e) { /* dan geldt het tot je de pagina sluit */ } }
  function nietGemeld(k) { delete gemeld[k]; if (gemeldZin[k]) zinZet(k, ''); }
  function rijdtNu() { return !!(RIT && RIT.loopt && (RIT.snelheid > TYP_STIL_MS || (RIT.hier && RIT.hier.snelheid > TYP_STIL_MS))); }
  function zinVak(k) {
    var vak = el('div', null, { class: 'zinVak' });
    if (rijdtNu()) { vak.appendChild(el('p', 'Er iets bij schrijven kan als je stilstaat.', { class: 'klein' })); return vak; }
    var l = el('label', 'Wil je er iets bij schrijven?'), t = el('textarea', null, { rows: '3', maxlength: String(LW.ZIN_MAX), 'data-eigen': '' }), b = el('button', 'Bewaar mijn zin', { class: 'fout', type: 'button' }), z = el('p', '', { class: 'klein', role: 'status' });
    t.value = gemeldZin[k] || ''; l.appendChild(t);
    b.addEventListener('click', function () {
      if (rijdtNu()) { z.textContent = 'Er iets bij schrijven kan als je stilstaat.'; return; }
      t.value = LW.schoonZin(t.value); zinZet(k, t.value); z.textContent = t.value ? 'Bewaard. Dit blijft op je telefoon.' : 'Er staat nu niets bij.';
    });
    vak.append(l, b, z); return vak;
  }
  // 678/624: het verhaal dat je net hoorde, ook als je al verder bent. Achter Meer; het heeft geen haast.
  var VORIG = { open: false };
  function vorigWelk() {
    var l = (RIT && RIT.hoorde) || [], nu = !$('#ritStop').hidden && RIT.verhaalVan ? sleutelVan(RIT.stop, RIT.verhaalVan) : '';
    return l.filter(function (x) { return x.k !== nu; }).slice(-1)[0] || null;
  }
  function vorigToon() {
    var vak = $('#ritVorig'), x = vorigWelk(), uit = [];
    vak.hidden = !x; if (!x) { vak.replaceChildren(); return; }
    uit.push(el('p', 'Vorige verhaal: ' + schermNaam(x.s) + '.'));
    if (gemeld[x.k]) uit.push(el('p', 'Dank je. Dit verhaal klinkt hier niet meer.'), zinVak(x.k), el('button', 'Toch weer laten horen', { class: 'fout', 'data-knop': 'vorigTerug' }));
    else uit.push(el('button', 'Klopt dit niet?', { class: 'fout', 'data-knop': 'vorigFout', 'aria-expanded': VORIG.open ? 'true' : 'false' }));
    if (!gemeld[x.k] && VORIG.open) {
      uit.push(el('p', 'Wat klopt er niet?'));
      [['feit', 'Een feit klopt niet'], ['plek', 'Verkeerde plek'], ['anders', 'Iets anders']].forEach(function (y) { uit.push(el('button', y[1], { class: 'fout', 'data-vorigfout': y[0] })); });
    }
    vak.replaceChildren.apply(vak, uit); if (VORIG.open) vak.scrollIntoView({ block: 'nearest' });
  }
  function vorigFout() { VORIG.open = !VORIG.open; vorigToon(); }
  function vorigMeld(keuze) {
    var x = vorigWelk(); if (!x) return;
    gemeld[x.k] = keuze; bewaarGemeld(); vorigToon();
    if (RIT.maat) maatLijst();
  }
  function vorigTerug() { var x = vorigWelk(); if (!x) return; nietGemeld(x.k); bewaarGemeld(); VORIG.open = false; vorigToon(); if (RIT.maat) maatLijst(); }
  function foutZinToon() {
    var s = RIT && RIT.stop, v = s && s.verhalen.filter(function (x) { return gemeld[sleutelVan(s, x)]; }).slice(-1)[0];
    if (v) $('#foutZin').replaceChildren(zinVak(RIT.gemeldK && gemeld[RIT.gemeldK] ? RIT.gemeldK : sleutelVan(s, v))); else $('#foutZin').replaceChildren();
  }
  function sleutelVan(s, v) { return K.verhaalSleutel(v.stop || s.id, v.nr); }   // dezelfde sleutel als op de pagina's
  // 678/575: wat dit toestel al hoorde ({ "stop#nr": keer }), zodat een plek met veel verhalen de volgende keer iets anders
  // vertelt. Blijft op het toestel, zonder tijd en zonder plek. Binnen een rit staat de keuze per plek vast.
  var GEHOORD_SLEUTEL = 'lrnieuw_gehoord', gehoord = {};
  try { gehoord = JSON.parse(localStorage.getItem(GEHOORD_SLEUTEL)) || {}; } catch (e) { gehoord = {}; }
  function telGehoord(s, v) {
    RIT.gehoordNamen = RIT.gehoordNamen || []; if (RIT.gehoordNamen.indexOf(schermNaam(s)) < 0) RIT.gehoordNamen.push(schermNaam(s));
    var k = sleutelVan(s, v);
    (RIT.namenVan = RIT.namenVan || {})[k] = schermNaam(s);
    vraagGehoord(s, k);
    RIT.hoorde = (RIT.hoorde || []).filter(function (x) { return x.k !== k; }).concat({ s: s, k: k });
    RIT.geteld = RIT.geteld || {};
    if (RIT.geteld[k] || window.__lrTelNiet) return;
    RIT.geteld[k] = true; gehoord[k] = (Number(gehoord[k]) || 0) + 1;
    try { localStorage.setItem(GEHOORD_SLEUTEL, JSON.stringify(gehoord)); } catch (e) { /* dan geldt het tot je de pagina sluit */ }
  }
  // 678/579: waar wil je over horen? Onderwerpen en bronnen die uit staan, en een verhaal dat je oversloeg, klinken onderweg niet. Een
  // pagina lees je omdat je haar zelf opent: daar staat alles. Blijft op het toestel.
  var LK = window.LRLuisterkeuze, KEUS_SLEUTEL = 'lrnieuw_luister', OVER_SLEUTEL = 'lrnieuw_over', uitstaand = LK.schoonUit(leesJson(KEUS_SLEUTEL)), over = leesJson(OVER_SLEUTEL) || {};
  function leesJson(k) { try { return JSON.parse(lees(k)) || null; } catch (e) { return null; } }
  function magVerhaal(s, v) { var k = sleutelVan(s, v); return !gemeld[k] && !over[k] && LK.hoort(v, uitstaand); }
  function luisterToon() {
    var alle = [], gezien = {};
    if (!data) { laad().then(luisterToon, function () { /* dan blijft de lijst leeg */ }); return; }
    data.stops.forEach(function (s) { s.verhalen.forEach(function (v) { var k = sleutelVan(s, v); if (!gezien[k]) { gezien[k] = 1; alle.push(v); } }); });
    var t = LK.tel(alle), rij = function (soort, x) {
      var aan = uitstaand[soort].indexOf(x.id) < 0, b = el('button', null, { type: 'button', class: 'schakel', role: 'switch', 'data-luister': soort, 'data-id': x.id, 'aria-checked': aan ? 'true' : 'false' });
      var n = el('span', x.naam); n.appendChild(el('small', x.n === 1 ? '1 verhaal' : x.n + ' verhalen')); b.appendChild(n); b.appendChild(el('b', aan ? '✓ Aan' : '✕ Uit')); return b;
    };
    $('#luisterOnderwerpen').replaceChildren.apply($('#luisterOnderwerpen'), t.onderwerpen.map(function (x) { return rij('onderwerpen', x); }));
    $('#luisterBronnen').replaceChildren.apply($('#luisterBronnen'), t.bronnen.map(function (x) { return rij('bronnen', x); }));
    var hoor = alle.filter(function (v) { return LK.hoort(v, uitstaand); }).length, n = Object.keys(over).length;
    $('#luisterStand').textContent = hoor === alle.length ? 'Alles' : hoor ? hoor + ' van de ' + alle.length + ' verhalen' : 'Niets';
    $('#luisterZin').textContent = hoor ? '' : 'Zo hoor je onderweg geen enkel verhaal. Zet er minstens een aan.';
    $('[data-knop="overWis"]').hidden = !n; $('[data-knop="overWis"]').textContent = n === 1 ? 'Laat 1 overgeslagen verhaal weer horen' : 'Laat ' + n + ' overgeslagen verhalen weer horen';
  }
  function luisterZet(soort, id) {
    var l = uitstaand[soort], i = l.indexOf(id);
    if (i >= 0) l.splice(i, 1); else l.push(id);
    bewaar(KEUS_SLEUTEL, JSON.stringify(uitstaand)); luisterVers(); luisterToon();
    var b = document.querySelector('[data-luister="' + soort + '"][data-id="' + id + '"]'); if (b) b.focus();
  }
  function overWis() { over = {}; bewaar(OVER_SLEUTEL, '{}'); luisterVers(); luisterToon(); }
  // Midden in een rit: plekken waar je nog niet was kiezen opnieuw; wat al klinkt of klonk blijft zoals het was.
  function luisterVers() { if (RIT && RIT.keus) { var hier = RIT.stop && RIT.stop.id, k = RIT.keus[hier]; RIT.keus = {}; if (hier && k) RIT.keus[hier] = k; } }
  // "Ander verhaal": dit verhaal hoef je niet meer te horen (tot je het in Instellingen terugzet). Is er bij deze plek nog een, dan klinkt dat.
  function anderVerhaal() {
    if (!RIT || !RIT.verhaalVan) return;
    var s = RIT.stop;
    over[sleutelVan(s, RIT.verhaalVan)] = 1; bewaar(OVER_SLEUTEL, JSON.stringify(over));
    helemaalStil();
    var volg = s.verhalen.filter(function (v) { return magVerhaal(s, v) && !(RIT.geteld || {})[sleutelVan(s, v)]; })[0];
    RIT.wacht = (RIT.wacht || []).filter(function (w) { return !(w.s === s && volg && sleutelVan(s, w.v) === sleutelVan(s, volg)); });
    if (volg) { toonStop(s.id, volg); return; }
    RIT.verhaal = ''; RIT.verhaalVan = null; RIT.rust = 0;
    stopZin('Overgeslagen. Over deze plek is er geen ander verhaal.'); $('#ritStopBron').textContent = '';
    ['ritLuister', 'fout', 'ander'].forEach(function (k) { $('[data-knop="' + k + '"]').hidden = true; }); $('#foutKeuze').hidden = true;
    toonWacht();
  }
  // Een zin van de app op de plek waar anders het verhaal staat.
  function stopZin(z) { var t = $('#ritStopTekst'); t.removeAttribute('data-eigen'); t.removeAttribute('lang'); t.textContent = z; }
  // Inspreken (678/579): de browser maakt er tekst van, de zoekknop ernaast zoekt. Alleen na een tik; de knop is er alleen als dit toestel
  // het kan. Altijd in het Nederlands: het zijn Nederlandse namen.
  var MIC = { bezig: null }, MIC_BEELD = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
  function micKlaar() {
    var S = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!S) return;
    Array.prototype.forEach.call(document.querySelectorAll('.zoek'), function (z) {
      var veld = z.querySelector('input'), b = el('button', null, { type: 'button', class: 'mic', 'data-mic': veld.id, 'aria-label': 'Spreek het in', 'aria-pressed': 'false' });
      b.innerHTML = MIC_BEELD;
      z.appendChild(b);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.micUitleg'), function (p) { p.hidden = false; });
  }
  function micTik(b) {
    var S = window.SpeechRecognition || window.webkitSpeechRecognition, veld = document.getElementById(b.getAttribute('data-mic')), uit = $(ZOEKVELD[veld.id].uit);
    if (MIC.bezig) { var oud = MIC.bezig; MIC.bezig = null; try { oud.r.abort(); } catch (e) { /* al klaar */ } micStand(oud.b, false); oud.uit.textContent = ''; if (oud.b === b) return; }
    if (veld.disabled) return;
    var r = new S(), nu = { r: r, b: b, uit: uit, tekst: '' }; uitlegWeg();
    MIC.bezig = nu; r.lang = 'nl-NL'; r.interimResults = false; r.maxAlternatives = 1;
    var af = function (zin) { if (MIC.bezig !== nu) return; MIC.bezig = null; micStand(b, false); uit.textContent = zin || ''; };
    r.onresult = function (e) { try { nu.tekst = e.results[0][0].transcript; } catch (f) { nu.tekst = ''; } };
    r.onerror = function (e) { var mijn = MIC.bezig === nu; af(opDit(LK.spraakFout(e && e.error))); if (mijn && TOE.geweigerd('microfoon', e && e.error)) uitlegAan(uit, 'microfoon'); };
    r.onend = function () {
      if (MIC.bezig !== nu) return;
      var t = LK.schoonGesproken(nu.tekst);
      if (!t) { af(LK.spraakFout('no-speech')); return; }
      var mij = LK.eigenPlek(t, mijnPlekken()), kies = ZOEKVELD[veld.id].kies;
      if (mij && mij.mist) { af('Je hebt nog geen plek met de naam ' + mij.mist + ' bewaard.'); return; }
      if (mij) { af(''); kies({ naam: mij.plek.naam, lat: mij.plek.lat, lon: mij.plek.lon }); return; }
      af(''); veld.value = t; b.parentNode.querySelector('[data-knop]').click();
    };
    helemaalStil();   // anders hoort hij de gids praten
    micStand(b, true); uit.textContent = 'Ik luister. Zeg een plaats of adres.';
    try { r.start(); } catch (e) { af(LK.spraakFout('')); }
  }
  // 678/627: EEN GESPROKEN OPDRACHT ONDERWEG, achter Meer. Een tik = een keer luisteren, nooit vanzelf. Alleen de vaste opdrachten van opdracht.js; "stop" stopt
  // het praten, niet de rit. Een verhaal dat klonk wacht zolang (STEM.houd) en gaat daarna verder; een afslag gaat voor en breekt het luisteren af.
  var OD = window.LROpdracht, ZEG = { bezig: null, nr: 0 }, ZEG_DICHT_MS = window.__lrZegDichtMs || 8000;
  var ZEG_UITLEG = 'Tik en zeg iets. De maker van je browser (Google of Apple) maakt er tekst van; wij bewaren niets.';
  var ZEG_KENT = 'Dat ken ik niet. Zeg: stop, ander verhaal, nog een keer, waar ben ik, wat is dit, of naar huis.';
  function zegKan() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  function zegToon(open) {
    var vak = $('#ritZeg'), b = vak.querySelector('button');
    vak.hidden = !zegKan() || !RIT || !RIT.loopt; uitlegWeg();
    ZEG.nr++; if (!open) { zegAf(''); return; }
    if (!b) {
      b = el('button', null, { type: 'button', class: 'mic', 'data-knop': 'zeg', 'aria-label': 'Zeg een opdracht', 'aria-pressed': 'false' });
      b.innerHTML = MIC_BEELD; vak.insertBefore(b, vak.firstChild);
    }
    $('#zegZin').textContent = ZEG_UITLEG;
  }
  function zegStand(ja) { var b = $('#ritZeg button'); if (!b) return; b.setAttribute('aria-pressed', ja ? 'true' : 'false'); b.setAttribute('aria-label', ja ? 'Stop met luisteren' : 'Zeg een opdracht'); }
  function zegAf(zin) {
    var nu = ZEG.bezig; ZEG.bezig = null; zegStand(false);
    if (nu) { try { nu.abort(); } catch (e) { /* al klaar */ } }
    if (zin) $('#zegZin').textContent = zin;
  }
  function zegTik() {
    if (!RIT || !RIT.loopt) return;
    ZEG.nr++; if (ZEG.bezig) { zegAf(ZEG_UITLEG); return; }
    if (afslagKlinkt()) { $('#zegZin').textContent = 'Er klinkt nu een afslag. Tik zo nog eens.'; return; }
    uitlegWeg();
    var S = window.SpeechRecognition || window.webkitSpeechRecognition, r = new S(), hoorde = [], punt = verhaalPunt();
    helemaalStil();   // anders hoort hij de gids praten
    if (punt && (punt.tijd != null || punt.vanaf != null)) STEM.houd = { punt: punt, sinds: Date.now() };
    r.lang = window.LRTaal.een(TL.taal()).stem; r.interimResults = false; r.maxAlternatives = 3;
    r.onresult = function (e) { try { hoorde = Array.prototype.map.call(e.results[0], function (x) { return x.transcript; }); } catch (f) { hoorde = []; } };
    r.onerror = function (e) {
      if (ZEG.bezig !== r) return;
      var code = e && e.error; ZEG.bezig = null; zegStand(false);
      $('#zegZin').textContent = code === 'not-allowed' || code === 'service-not-allowed' ? opDit('De microfoon mag niet van je telefoon.') : code === 'network' ? 'Dit heeft internet nodig.' : code === 'no-speech' ? 'Ik hoorde niets. Tik nog eens op de microfoon.' : 'Ik verstond je niet. Tik nog eens.';
      if (TOE.geweigerd('microfoon', code)) uitlegAan($('#ritZeg'), 'microfoon');
    };
    r.onend = function () {
      if (ZEG.bezig !== r) return;
      ZEG.bezig = null; zegStand(false);
      if (!RIT || !RIT.loopt) return;
      if (!hoorde.length) $('#zegZin').textContent = 'Ik hoorde niets. Tik nog eens op de microfoon.'; else zegDoe(OD.kies(hoorde));
    };
    ZEG.bezig = r; zegStand(true); $('#zegZin').textContent = 'Ik luister...';
    try { r.start(); } catch (e) { ZEG.bezig = null; zegStand(false); $('#zegZin').textContent = 'Ik verstond je niet. Tik nog eens.'; }
  }
  // Een antwoord op het scherm en hardop. Het verhaal dat wachtte gaat erna verder.
  function zegAntwoord(z) {
    var p = STEM.houd && STEM.houd.punt, nr = ++ZEG.nr; $('#zegZin').textContent = z;
    // rijd je, dan komt de kaart na een paar tellen vanzelf terug
    setTimeout(function () { if (ZEG.nr === nr && !ZEG.bezig && RIT && RIT.loopt && rijdtNu()) zegKlaar(); }, ZEG_DICHT_MS);
    if (!zeg(z)) return;
    if (p) verder(p, Date.now() + Math.max(2500, z.length * 90 / tempoNu()));
  }
  function zegKlaar() { if (!$('#ritMeer').hidden) meerWissel(); }   // de kaart komt terug
  function zegDoe(wat) {
    if (wat === 'stil') { helemaalStil(); RIT.wacht = []; RUSTIG = null; RIT.leesTot = 0; toonWacht(); zegKlaar(); return; }
    if (wat === 'ander') { if (RIT.verhaalVan && !$('#ritStop').hidden) { zegKlaar(); anderVerhaal(); } else zegAntwoord('Er is nu geen verhaal om over te slaan.'); return; }
    if (wat === 'nog') { if (RIT.verhaalVan) { zegKlaar(); luister(); } else zegAntwoord(zegVolgende() || 'Er is nog niets om te herhalen.'); return; }
    if (wat === 'waar') { zegWaar(); return; }
    if (wat === 'dit') { zegDit(); return; }
    if (wat === 'huis') { zegHuis(); return; }
    zegAntwoord(wat === 'rit' ? 'De rit stoppen doe je met de knop.' : ZEG_KENT);
  }
  // Geen verhaal om te herhalen: dan de afslag die eraan komt, met de afstand van nu.
  function zegVolgende() {
    var u = RIT.laatste, v; if (!u || u.vanRoute) return '';
    if (RIT.trekker) { v = TR.volgende(RIT.trekker.aanwijzingen, u.voortgang); return v ? TR.zin(window.Trekkerroute, v.aanwijzing, v.meter) : ''; }
    if (!RIT.afslagen || A.inGat(RIT.afslagen, u.voortgang)) return '';
    v = A.kies(RIT.afslagen, u.voortgang, RIT.vervoer, null, RIT.gezegdAf).volgende;
    return v && v.aanwijzing.soort !== 'kijk' ? A.zin(v.aanwijzing, v.meter, RIT.vervoer) : '';
  }
  function zegWaar() {
    if (!RIT.hier) { zegAntwoord('Je telefoon vindt je plek nu niet.'); return; }
    laad().then(function (d) { if (!RIT || !RIT.hier) return; zegAntwoord(K.hierZin(K.dichtstbij(RIT.hier, d.plaatsen))); }, function () { zegAntwoord('De plaatsen zijn nu niet te laden.'); });
  }
  function zegDit() {
    if (!RIT.hier) { zegAntwoord('Je telefoon vindt je plek nu niet.'); return; }
    var zonder = !!RIT.trekker;
    plekkenMetNaam(zonder).then(function (l) {
      if (!RIT || !RIT.hier) return;
      var x = OD.dichtst(l, RIT.hier, K.afstandM, OD.DIT_M);
      zegAntwoord(!x ? 'Hier vlakbij ken ik geen plek met een naam.' : 'Het dichtstbij is ' + x.plek.naam + ', ' + K.afstandTekst(x.meter) + '.' + (x.plek.verhaalId ? ' Er is een verhaal over deze plek.' : ''));
    }, function () { zegAntwoord('De plaatsen zijn nu niet te laden.'); });
  }
  // "Naar huis": een nieuwe rit van hier naar je eigen plek Thuis, met hetzelfde vervoer, over de wegen die dit vervoer altijd neemt. Lukt het niet, dan gaat je
  // rit gewoon door. Op de boot, de pont en in de bus kan het niet: daar rekenen we niets uit.
  function zegHuis() {
    var p = LK.eigenPlek('thuis', mijnPlekken()), oud = RIT, h = RIT.hier, trek = !!RIT.trekker, bord = trek ? tr : keuze;
    if (!heenKan() || RIT.ov) { zegAntwoord('Naar huis wijzen kan ik hier niet.'); return; }
    if (!p || p.mist) { zegAntwoord('Je hebt nog geen plek met de naam Thuis bewaard.'); return; }
    if (!h) { zegAntwoord('Je telefoon vindt je plek nu niet.'); return; }
    var was = {}; ['van', 'naar', 'vanPlek', 'naarPlek', 'terug', 'vorm', 'via', 'vervoer'].forEach(function (k) { was[k] = bord[k]; });
    var van = { naam: HIER_NAAM, lat: h.lat, lon: h.lon }, naar = { naam: p.plek.naam, lat: p.plek.lat, lon: p.plek.lon };
    zegAntwoord('Ik zoek de weg naar huis.');
    bord.vanPlek = van; bord.naarPlek = naar; bord.van = bord.naar = EIGEN_PLEK; bord.terug = false;
    if (!trek) { keuze.vorm = 'vannaar'; keuze.via = []; keuze.vervoer = vNu().vervoer; }
    (trek ? trMaak() : reisMaak()).then(function (goed) {
      if (goed) { trek ? trEigen('van', van) : vnEigen('van', van); trek ? trEigen('naar', naar) : vnEigen('naar', naar); if (RIT) ritStart(); return; }
      Object.keys(was).forEach(function (k) { bord[k] = was[k]; });
      if (RIT && RIT.loopt) zegAntwoord('Naar huis vond ik geen weg. Je rit gaat gewoon door.');
    });
  }
  function micStand(b, ja) { b.setAttribute('aria-pressed', ja ? 'true' : 'false'); b.setAttribute('aria-label', ja ? 'Stop met luisteren' : 'Spreek het in'); }
  // 678/586: verhalen die hetzelfde vertellen (inhoud/zelfde.json, met de hand gelezen): in een rit klinkt er een van.
  function alVerteld(k) {
    return !!(RIT && RIT.geteld && data && data.zelfde) && data.zelfde.some(function (g) { return g.indexOf(k) >= 0 && g.some(function (q) { return q !== k && RIT.geteld[q]; }); });
  }
  // vertellen twee verhalen van deze plek hetzelfde, dan doet alleen het minst gehoorde mee (anders bleef er een stil van de twee)
  function eenPerSoort(s, l) {
    var k = function (v) { return sleutelVan(s, v); }, n = function (v) { return Number((gehoord || {})[k(v)]) || 0; };
    return l.filter(function (v, i) { return !((data && data.zelfde) || []).some(function (g) { return g.indexOf(k(v)) >= 0 && l.some(function (w, j) { return j !== i && g.indexOf(k(w)) >= 0 && (n(w) < n(v) || (n(w) === n(v) && j < i)); }); }); });
  }
  function hoorbaarLijst(s) {
    var weg = function (v) { return magVerhaal(s, v) && !alVerteld(sleutelVan(s, v)); };
    if (!RIT) return s.verhalen.filter(weg);
    RIT.keus = RIT.keus || {};
    if (!RIT.keus[s.id]) RIT.keus[s.id] = K.perBezoek(eenPerSoort(s, s.verhalen.filter(weg)), function (v) { return sleutelVan(s, v); }, gehoord);
    return RIT.keus[s.id].filter(weg);
  }
  function hoorbaar(s) { return hoorbaarLijst(s)[0] || null; }
  // ---- 678/580: jouw spullen. Bewaarde routes, je ritten, je plekken, delen en GPX. Het rekenen staat in spullen.js; hier het
  // scherm en de opslag. Alles blijft op dit toestel. Delen doe je zelf, met een tik; een link draagt alles achter het hekje,
  // dus ook dan gaat er niets naar een server van ons.
  var S = window.LRSpullen, ROUTE_SLEUTEL = 'lrnieuw_routes', RIT_SLEUTEL = 'lrnieuw_ritten', PLEK_SLEUTEL = 'lrnieuw_plekken', LAATST_SLEUTEL = 'lrnieuw_laatst', LOPEND_SLEUTEL = 'lrnieuw_lopend';
  var DEEL = { wat: null, terug: null, link: '' }, BEW = { terug: null, wis: null, naam: null }, LOPEND_ELKE_MS = 15000;
  function bewaarJson(k, x) { try { localStorage.setItem(k, JSON.stringify(x)); return true; } catch (e) { return false; } }
  function leesRoutes() { return S.schoonRoutes(leesJson(ROUTE_SLEUTEL)); }
  function mijnPlekken() { return S.schoonPlekken(leesJson(PLEK_SLEUTEL)); }
  function laatst() { return S.schoonPlekken(leesJson(LAATST_SLEUTEL), S.MAX.laatst); }
  // 678/621: je laatste plek. Alleen na een tik waarbij je plek gevonden is; hoogstens zeven dagen, alleen op dit toestel. Hij
  // wordt nooit vanzelf gebruikt: alleen als er geen plek komt en jij op de knop tikt. Een route die er begint deel je niet.
  var HIERLAATST_SLEUTEL = 'lrnieuw_laatste_plek', LAATSTE_NAAM = 'Je laatste plek', PLEK_ELKE_MS = 60000, plekOnthouden = 0;
  function onthoudPlek(lat, lon) {
    if (!isFinite(lat) || !isFinite(lon)) return;
    bewaarJson(HIERLAATST_SLEUTEL, { lat: Math.round(lat * 1e5) / 1e5, lon: Math.round(lon * 1e5) / 1e5, t: Date.now() });
  }
  function laatstePlek() {
    var x = S.laatstePlek(leesJson(HIERLAATST_SLEUTEL), Date.now());
    if (!x && lees(HIERLAATST_SLEUTEL)) wisSleutel(HIERLAATST_SLEUTEL);
    return x;
  }
  function laatsteKnop(vak, kies) {
    var p = laatstePlek(); if (!p) return;
    var b = el('button', 'Neem mijn laatste plek (van ' + S.wanneer(p.t, Date.now()) + ')', { type: 'button', class: 'plek', 'data-laatsteplek': '' });
    b.addEventListener('click', function () { b.remove(); var q = laatstePlek(); if (q) kies({ naam: LAATSTE_NAAM, lat: q.lat, lon: q.lon }); });
    vak.appendChild(b);
  }
  function plekWis() { wisSleutel(HIERLAATST_SLEUTEL); plekWisToon(); $('#plekWisZin').textContent = 'Je laatste plek is gewist.'; }
  function plekWisToon() { var p = laatstePlek(); $('[data-knop="plekWis"]').hidden = !p; $('#plekWisZin').textContent = ''; }
  function laatstErbij(p) { if ([HIER_NAAM, KAART_NAAM, LAATSTE_NAAM].indexOf(p.naam) < 0 && !mijnPlekken().some(function (m) { return m.naam === p.naam; })) bewaarJson(LAATST_SLEUTEL, S.erbij(laatst(), { naam: p.naam, lat: p.lat, lon: p.lon }, 'naam', S.MAX.laatst)); }

  // Wat staat er nu op het ritscherm? Een vaste route (code) of een route die we zelf maakten of kregen.
  function ritSpul() {
    if (!RIT || RIT.trekker || RIT.vrij || RIT.ov) return null;
    if (RIT.r && !RIT.bew && !RIT.om) return { id: 'r-' + RIT.r.code, code: RIT.r.code };
    if (RIT.spul) return RIT.spul;
    var naam = RIT.naam, d = new Date(), x = S.maak({ naam: naam, vervoer: RIT.vervoer || keuze.vervoer, lijn: RIT.lijn, cum: RIT.cum, stops: eigenStops(), sm: RIT.sm.filter(function (x) { return eigenStops().some(function (s) { return s.id === x.id; }); }), afslagen: RIT.afslagen });
    if (naam === 'Jouw route') x.naam = 'Rondje van ' + K.afstandTekst(RIT.cum[RIT.cum.length - 1]).replace('op ', '');
    x.id = 'e-' + d.getTime();
    if (RIT.uitLaatste) x.laatste = true;
    return (RIT.spul = x);
  }
  // 678/625: een verhaal dat je wilt onthouden. De lijst bevat alleen nummers van verhalen; de tekst komt uit de gids zelf.
  var STER_SLEUTEL = 'lrnieuw_sterren';
  function sterren() { return S.schoonSterren(leesJson(STER_SLEUTEL)); }
  function onthoudZet(b, ja) { b.setAttribute('aria-pressed', ja ? 'true' : 'false'); b.textContent = ja ? '\u2605 Onthouden' : '\u2606 Onthoud dit verhaal'; }
  function onthoudKnop(k) { var b = el('button', null, { class: 'fout', 'data-onthoud': k }); onthoudZet(b, sterren().indexOf(k) >= 0); return b; }
  function onthoudWissel(k) { var l = S.sterAanUit(sterren(), k); bewaarJson(STER_SLEUTEL, l); return l.indexOf(k) >= 0; }
  function onthoudRit() { if (!RIT || !RIT.stop || !RIT.verhaalVan) return; var k = sleutelVan(RIT.stop, RIT.verhaalVan); onthoudZet($('[data-knop="onthoud"]'), onthoudWissel(k)); }
  function sterVerhaal(d, k) {
    var n = k.split('#'), s = d.stops.filter(function (q) { return q.id === n[0]; })[0], v = s && s.verhalen.filter(function (q) { return String(q.nr) === n[1] && !q.stop; })[0];
    return v ? { s: s, v: v } : null;
  }
  function sterrenToon(d) {
    var vak = $('#bewaardSterren'), uit = sterren().map(function (k) {
      var q = sterVerhaal(d, k); if (!q) return null;
      var det = el('details'), x = inTaal(q.v); det.appendChild(el('summary', 'Lees')); det.appendChild(eigenTekst(el('p'), x));
      return kaartje('', el('b', naamVan(q.s), { 'data-eigen': '' }), [det], [el('button', 'Luister', { class: 'download', 'data-sterluister': k }), weghaalKnop('ster', k)]);
    }).filter(Boolean);
    vak.replaceChildren.apply(vak, uit.length ? uit : [el('p', 'Nog niets. Tik bij een verhaal op Onthoud.', { class: 'klein' })]);
  }
  function sterLuister(k) { laad().then(function (d) { var q = sterVerhaal(d, k); if (q) speel(k, inTaal(q.v).tekst); }); }
  function isBewaard(id) { return leesRoutes().some(function (x) { return x.id === id; }); }
  function sterZet(b, ja) { b.setAttribute('aria-pressed', ja ? 'true' : 'false'); b.textContent = ja ? '★ Bewaard' : '☆ Bewaar'; }
  function sterKnop(code) { var b = el('button', null, { class: 'download', 'data-ster': code }); sterZet(b, isBewaard('r-' + code)); return b; }
  function sterWissel(x) {   // -> staat hij nu bewaard?
    var l = leesRoutes(), al = l.some(function (y) { return y.id === x.id; });
    bewaarJson(ROUTE_SLEUTEL, al ? l.filter(function (y) { return y.id !== x.id; }) : S.erbij(l, x, 'id', S.MAX.routes));
    return !al && isBewaard(x.id);
  }
  // 678/728: zeg vooraf wat de eerste rit ophaalt (het stille bewaren hierboven). Staat de app al op de telefoon, dan niets.
  // Het getal is nagemeten in check_lr_nieuw_zelfbewaren: komt er veel bij, dan is die toets rood.
  function bewaarZin() {
    var p = $('#ritBewaar'); p.hidden = true;
    if (!RIT || RIT.loopt || !('serviceWorker' in navigator) || !window.caches) return;
    var r = RIT;
    window.caches.match('./index.html').then(function (al) { if (RIT === r && !r.loopt && !$('[data-knop="ritStart"]').hidden) p.hidden = !!al; }, function () { /* dan zeggen we niets */ });
  }
  function voorafToon() {
    bewaarZin();
    var mag = !!RIT && !RIT.trekker && !RIT.vrij && !RIT.ov && !RIT.loopt;
    $('#ritVooraf').hidden = !mag || !!RIT.uitLaatste; stijlToon(mag); $('[data-knop="anders"]').hidden = !(RIT && !RIT.loopt && andersKan());   // een route die bij je laatste plek begint of eindigt deel je niet
    $('[data-knop="andersom"]').hidden = !(mag && RIT.r && RIT.r.om && !RIT.bew); zetSchakel('andersom', mag && !!RIT.om);
    vragenToon();
    if (mag) sterZet($('[data-knop="bewaarRoute"]'), RIT.r && !RIT.bew && !RIT.om ? isBewaard('r-' + RIT.r.code) : !!RIT.spul && isBewaard(RIT.spul.id));
  }
  // 678/592: op je beginscherm. Android vraagt het zelf als het kan (dat venster tonen we pas na een tik); anders zeggen we de stappen.
  var VENSTER = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); VENSTER = e; });
  function opSchermToon() { var al = false; try { al = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches; } catch (e) { /* dan tonen we de knop */ } $('#opScherm').hidden = al; $('#opSchermZin').textContent = ''; }
  function opSchermDoe() {
    if (VENSTER) { var v = VENSTER; VENSTER = null; v.prompt(); return; }
    $('#opSchermZin').textContent = /iPhone|iPad/.test(navigator.userAgent) ? 'Tik onderaan op het deelteken en kies: Zet op beginscherm.' : 'Tik rechtsboven op de drie puntjes en kies: Toevoegen aan startscherm.';
  }
  // 678/592: Mooi of Snel, voor je begint. De keuze wordt onthouden voor een volgende reis.
  var STIJL_SLEUTEL = 'lrnieuw_stijl', STIJL_VERSCHIL_M = 300;   // tachtig meter verschil is geen keuze
  function stijlToon(mag) {
    var s = mag && RIT && RIT.stijl; $('#ritStijl').hidden = !s; if (!s) return;
    [['mooi', s.mooi, !s.snel && !s.ander], ['snel', s.kort, s.snel && !s.ander]].forEach(function (x) {
      var b = $('[data-knop="' + x[0] + '"]'); b.setAttribute('aria-pressed', String(x[2]));
      b.querySelector('small').textContent = (Math.round(x[1].meters / 100) / 10).toFixed(1).replace('.', ',').replace(',0', '') + ' km, ' + M.tijd(Math.max(2, x[1].minuten));
    });
  }
  function stijlKies(snel) { var s = RIT && RIT.stijl; if (!s || RIT.loopt || (s.snel === snel && !s.ander)) return; bewaar(STIJL_SLEUTEL, snel ? 'snel' : 'mooi'); s.over(); }
  function bewaarRoute() { var x = ritSpul(); if (x) sterZet($('[data-knop="bewaarRoute"]'), sterWissel(x)); }

  // Een bewaarde of gedeelde route openen: dezelfde lijn, dezelfde afslagen. Hij wordt niet opnieuw uitgerekend: van de route af =
  // terugwijzen, net als bij een vaste route. De verhalen komen uit de lijst van nu, op het nummer van de plek.
  function openRoute(x, terugNaar, zin) {
    if (x.code) {
      var vr = V.vanRoute(x.code); if (vr !== voertuigNu) toonVoertuig(vr);
      return Promise.resolve(loop(x.code, terugNaar, x.om === true));
    }
    var r = S.schoonRoute(x), v = r && V.vanVervoer(r.vervoer);
    if (!r || !v) return Promise.reject(new Error('route'));
    if (v !== voertuigNu) toonVoertuig(v);
    var geldt = wachtMerk();
    return Promise.all([laad(), maatLaad(), streekLaad()]).then(function (d) {
      if (!geldt()) return false;
      var alle = plekkenLijst(d), sm = [];
      var stops = r.plekken.map(function (p) {
        var s = d[0].stops.filter(function (q) { return q.id === p.id; })[0] || alle.filter(function (q) { return q.id === p.id; })[0];
        sm.push({ id: p.id, meter: p.meter });
        // 678/712: een plek met een verhaal die ver van de lijn staat kan alleen het verhaal van je bestemming zijn (in een link staat zijn plek op de lijn)
        if (s && s.verhalen.length && K.afstandM(s, p) <= M.EIND_STRAAL_M + 200 && K.opLijn(r.lijn, r.cum, s).afstand > K.NAAST_MAX_M) return Object.assign({}, s, { eind: true });
        return s && K.afstandM(s, p) < 300 ? s : { id: p.id, naam: p.naam, lat: p.lat, lon: p.lon, verhalen: [], eigen: true };
      });
      stopRit(); stil();
      var tot = r.cum[r.cum.length - 1], rond = K.afstandM(r.lijn[0], r.lijn[r.lijn.length - 1]) <= 150;
      RIT = { bew: true, uitLaatste: !!x.laatste, spul: x, r: r.vervoer === 'varen' ? { code: 'B0' } : null, maat: { stukken: [{ weg: true, lijn: r.lijn }], reis: { terug: rond } }, stops: stops, lijn: r.lijn, cum: r.cum, sm: sm, voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: K.ritNamen(stops), terug: terugNaar };
      if (r.vervoer !== 'varen') { RIT.vast = true; RIT.vervoer = r.vervoer; RIT.gezegdAf = {}; RIT.afslagen = A.metAankomst(r.afslagen, tot); }
      SCHERMEN.forEach(function (q) { $(q).hidden = q !== '#rit'; }); window.scrollTo(0, 0);
      kopZet(x.naam); $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false;
      $('#ritStand').textContent = K.afstandTekst(tot).replace('op ', '') + ', ' + stops.length + (stops.length === 1 ? ' plek.' : ' plekken.');
      $('#ritUitleg').textContent = [zin, r.vervoer === 'varen' ? 'Kijk zelf naar bruggen, sluizen en diepte: die staan er niet in.' : '', 'Deze route ligt vast. Ga je eraf, dan wijs ik je terug.'].filter(Boolean).join(' ');
      $('#ritUitleg').hidden = false; $('#ritPlekken').hidden = !stops.length;
      maatLijst(); tekenKaart();
      return true;
    });
  }

  // ---- het scherm Bewaard
  function bewaardOpen() { BEW.wis = null; BEW.naam = null; $('#bewaardZin').textContent = ''; $('#fotoZin').textContent = ''; SCHERMEN.forEach(function (q) { $(q).hidden = q !== '#bewaard'; }); bewaardToon(); window.scrollTo(0, 0); }
  function bewaardTerug() {
    stil();   // 678/641: een onthouden verhaal praat niet door als je van dit scherm weggaat; een knop om het te stoppen is er dan niet meer
    if (voertuigNu === 'trekker' || voertuigNu === 'scooter') { $('#bewaard').hidden = true; $('#trekker').hidden = false; vulMijn(); vorigeToon(); window.scrollTo(0, 0); return; }
    $('#bewaard').hidden = true; $('#start').hidden = false; verderToon(); window.scrollTo(0, 0); }
  function voertuigWoord(id) { var v = V.voertuig(id); return v ? v.woord : ''; }
  function kaartje(svg, kop, regels, knoppen) {
    var a = el('article', null, { class: 'spul' }), t = el('div', null, { class: 'tekst' });
    if (svg) { var s = el('div', null, { class: 'schets' }); s.innerHTML = svg; a.appendChild(s); }
    t.appendChild(kop); regels.filter(Boolean).forEach(function (r) { t.appendChild(typeof r === 'string' ? el('span', r) : r); });
    a.appendChild(t); var k = el('div', null, { class: 'paar' }); knoppen.forEach(function (b) { k.appendChild(b); }); a.appendChild(k);
    return a;
  }
  function naamVeld(x, nu) {
    var v = el('div', null, { class: 'veld' }), i = el('input', null, { id: 'naamVeld', class: 'plaats', type: 'text', maxlength: String(S.MAX.naam), autocomplete: 'off', 'aria-label': 'Naam voor deze route', placeholder: 'Naam voor deze route' });
    i.value = nu; v.appendChild(i); v.appendChild(el('button', 'Bewaar de naam', { class: 'download', 'data-naamjuist': x.id })); return v;
  }
  function naamBewaar(id) {
    var t = S.schoonNaam($('#naamVeld').value), l = leesRoutes().map(function (x) {
      if (x.id !== id) return x;
      var y = Object.assign({}, x); if (x.code) { if (t) y.eigen = t; else delete y.eigen; } else if (t) y.naam = t; return y;
    });
    bewaarJson(ROUTE_SLEUTEL, l); BEW.naam = null; bewaardToon();
  }
  function weghaalKnop(soort, id) { var ja = BEW.wis === soort + id; return el('button', ja ? 'Ja, haal weg' : 'Haal weg', { class: 'fout' + (ja ? ' zeker' : ''), 'data-weg': soort, 'data-id': id }); }
  function bewaardToon() {
    fotosToon();
    laad().then(function (d) {
      sterrenToon(d);
      var vak = $('#bewaardRoutes'), l = leesRoutes();
      vak.replaceChildren.apply(vak, l.length ? l.map(function (x) {
        var vast = x.code && d.routes.filter(function (q) { return q.code === x.code; })[0], r = x.code ? null : S.schoonRoute(x);
        if (x.code && !vast) return kaartje('', el('b', 'Deze route is er niet meer'), [], [weghaalKnop('route', x.id)]);
        var eigen = S.schoonNaam(x.eigen), naam = el('b', vast ? eigen || vast.naam : x.naam, vast && !eigen ? null : { 'data-eigen': '' }), lijn = vast ? K.lijnVan(vast.lijn) : r.lijn;
        return kaartje(loopSchets(lijn), naam, [voertuigWoord(vast ? V.vanRoute(x.code) : V.vanVervoer(r.vervoer)) + ' · ' + (vast ? vast.km + ' km' : K.afstandTekst(r.km * 1000).replace('op ', '')), vast && eigen ? vast.naam : '', vast ? gedaanVak(x.code, vast.lijn) : null, BEW.naam === x.id ? naamVeld(x, vast ? eigen || vast.naam : x.naam) : null],
          [el('button', 'Open', { class: 'download', 'data-open': x.id }), el('button', 'Naam', { class: 'download', 'data-naam': x.id }), weghaalKnop('route', x.id)]);
      }) : [el('p', 'Nog geen routes. Tik bij een route op Bewaar.', { class: 'klein' })]);
    }, function () { $('#bewaardRoutes').textContent = 'De lijst met routes is nu niet te laden. Probeer het zo nog eens.'; });
    var rv = $('#bewaardRitten'), ritten = S.schoonRitten(leesJson(RIT_SLEUTEL));
    var kids = ritten.map(function (x) {
      var kop = el('b', new Date(x.t).toLocaleDateString(TL.taal(), { weekday: 'long', day: 'numeric', month: 'long' }), { 'data-eigen': '' }), h = null;
      var k = KL.schoon(x.k), kd = null;   // 678/623: je eigen klok, per stop
      if (k) { kd = el('details'); kd.appendChild(el('summary', 'Eigen klok: ' + S.duur(k.ms / 1000))); var kl = el('ul'); k.tussen.forEach(function (t) { kl.appendChild(el('li', t.naam + ', na ' + S.duur(t.ms / 1000))); }); if (!k.tussen.length) kl.appendChild(el('li', 'Je kwam niet langs een stop.')); kd.appendChild(kl); }
      if (x.h.length) { h = el('details'); h.appendChild(el('summary', x.h.length === 1 ? '1 plek met een verhaal' : x.h.length + ' plekken met een verhaal')); var ul = el('ul'); x.h.forEach(function (n) { ul.appendChild(el('li', n)); }); h.appendChild(ul); }
      return kaartje(loopSchets(S.pakUit(x.l)), kop, [x.naam, voertuigWoord(x.voertuig) + ' · ' + K.afstandTekst(x.m).replace('op ', '') + ' · ' + S.duur(x.s), kd, h], [weghaalKnop('rit', String(x.t))]);
    });
    if (ritten.length > 1) kids.push(el('button', BEW.wis === 'ritalles' ? 'Ja, haal ze allemaal weg' : 'Haal alle ritten weg', { class: 'fout' + (BEW.wis === 'ritalles' ? ' zeker' : ''), 'data-weg': 'rit', 'data-id': 'alles' }));
    rv.replaceChildren.apply(rv, kids.length ? kids : [el('p', instel('ritten') === 'aan' ? 'Nog geen ritten. Een rit van meer dan 200 meter komt hier vanzelf te staan.' : 'Ritten bewaren staat uit. Je zet het aan bij Instellingen.', { class: 'klein' })]);
    var pv = $('#bewaardPlekken'), pl = mijnPlekken();
    pv.replaceChildren.apply(pv, pl.length ? pl.map(function (p) { return kaartje('', el('b', p.naam), [], (heenKan() ? [el('button', 'Ga erheen', { class: 'download', 'data-heenplek': p.naam })] : []).concat([el('button', 'Deel', { class: 'download', 'data-deelplek': p.naam }), weghaalKnop('plek', p.naam)])); }) : [el('p', 'Nog geen plekken. Zoek een adres bij "Van … naar …", of bewaar onderweg een plek.', { class: 'klein' })]);
  }
  // ---- 678/590: Mijn foto's (fotos.js bewaart, hier staat het scherm). Een foto gaat alleen weg van dit toestel als jij hem doorstuurt.
  var FOTO = { bij: null, urls: [] };
  function fotoMaak() { FOTO.bij = !$('#rit').hidden && RIT && RIT.stop ? K.kortNaam(RIT.stop) : null; $('#fotoBestand').value = ''; $('#fotoBestand').click(); }
  function fotoBinnen(bestand) {
    if (!bestand) return;
    var bij = FOTO.bij, zin = function (t) { $(bij ? '#ritFotoZin' : '#fotoZin').textContent = t; };
    zin('Bezig met bewaren...');
    LRFotos.bewaar(bestand, bij, Date.now()).then(function (f) { zin(bij ? 'Bewaard bij Mijn foto\'s.' : 'Bewaard.'); if (!$('#bewaard').hidden) fotosToon(); return f; }, function (e) {
      zin(e && e.message === 'vol' ? 'Je hebt al ' + LRFotos.MAX + ' foto\'s. Haal er eerst een weg.' : e && e.message === 'geen foto' ? 'Dit is geen foto die ik kan openen.' : 'Bewaren lukte niet op dit toestel.');
    });
  }
  function fotosToon() {
    var vak = $('#bewaardFotos');
    return LRFotos.lijst().then(function (l) {
      FOTO.urls.forEach(function (u) { URL.revokeObjectURL(u); }); FOTO.urls = [];
      vak.replaceChildren.apply(vak, l.length ? l.map(function (x) {
        var u = URL.createObjectURL(x.beeld), im = el('img', null, { src: u, alt: x.naam, 'data-eigen': '' }), t; FOTO.urls.push(u);
        t = new Date(x.id).toLocaleDateString(TL.taal(), { month: 'long', year: 'numeric' });
        var a = kaartje('', el('b', x.naam, { 'data-eigen': '' }), [el('span', t, { 'data-eigen': '' })], [el('button', 'Stuur door', { class: 'download', 'data-foto': String(x.id) }), weghaalKnop('foto', String(x.id))]);
        a.classList.add('foto'); a.insertBefore(im, a.firstChild); return a;
      }) : [el('p', 'Nog geen foto\'s.', { class: 'klein' })]);
    }, function () { vak.replaceChildren(el('p', 'Dit toestel kan geen foto\'s bewaren.', { class: 'klein' })); });
  }
  function fotoStuur(id) {
    LRFotos.lijst().then(function (l) {
      var x = l.filter(function (q) { return String(q.id) === id; })[0]; if (!x) return;
      var naam = S.bestandsnaam(x.naam).replace(/\.gpx$/, '') + '.jpg', f = null;
      try { f = new File([x.beeld], naam, { type: 'image/jpeg' }); } catch (e) { /* dan als download */ }
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function () { /* toch niet */ }); return; }
      bewaarBestand(x.beeld, naam); $('#fotoZin').textContent = 'Het bestand staat bij je downloads.';
    });
  }
  // Weghalen vraagt het eerst: de knop wordt "Ja, haal weg". Een andere tik maakt dat weer ongedaan.
  function haalWeg(soort, id) {
    if (BEW.wis !== soort + id) { BEW.wis = soort + id; bewaardToon(); return; }
    BEW.wis = null;
    if (soort === 'route') bewaarJson(ROUTE_SLEUTEL, leesRoutes().filter(function (x) { return x.id !== id; }));
    else if (soort === 'foto') { LRFotos.weg(id).then(fotosToon, fotosToon); return; }
    else if (soort === 'ster') bewaarJson(STER_SLEUTEL, sterren().filter(function (k) { return k !== id; }));
    else if (soort === 'plek') bewaarJson(PLEK_SLEUTEL, mijnPlekken().filter(function (x) { return x.naam !== id; }));
    else bewaarJson(RIT_SLEUTEL, id === 'alles' ? [] : S.schoonRitten(leesJson(RIT_SLEUTEL)).filter(function (x) { return String(x.t) !== id; }));
    bewaardToon();
  }
  function spulTik(t) {   // -> true als de tik hier hoorde
    var fo = t.closest('[data-foto]'); if (fo) { fotoStuur(fo.getAttribute('data-foto')); return true; }
    var na = t.closest('[data-naam]'); if (na) { BEW.naam = BEW.naam === na.getAttribute('data-naam') ? null : na.getAttribute('data-naam'); bewaardToon(); return true; }
    var nj = t.closest('[data-naamjuist]'); if (nj) { naamBewaar(nj.getAttribute('data-naamjuist')); return true; }
    var on = t.closest('[data-onthoud]'); if (on) { onthoudZet(on, onthoudWissel(on.getAttribute('data-onthoud'))); return true; }
    var sl = t.closest('[data-sterluister]'); if (sl) { sterLuister(sl.getAttribute('data-sterluister')); return true; }
    var gw = t.closest('[data-gedaanwis]'); if (gw) { gedaanWis(gw.getAttribute('data-gedaanwis')); return true; }
    var o = t.closest('[data-open]'), w = t.closest('[data-weg]'), st = t.closest('[data-ster]'), dr = t.closest('[data-deelroute]'), pb = t.closest('[data-plekals]');
    if (w) { haalWeg(w.getAttribute('data-weg'), w.getAttribute('data-id')); return true; }
    if (BEW.wis && !$('#bewaard').hidden) { BEW.wis = null; if (!o) { bewaardToon(); } }
    if (o) { var x = leesRoutes().filter(function (q) { return q.id === o.getAttribute('data-open'); })[0]; if (x) openRoute(x, bewaardOpen).catch(function () { bewaardOpen(); $('#bewaardZin').textContent = 'Deze route is nu niet te openen.'; }); return true; }
    if (st) { var c = st.getAttribute('data-ster'); sterZet(st, sterWissel({ id: 'r-' + c, code: c })); return true; }
    if (dr) { deelOpen({ slug: dr.getAttribute('data-deelroute') }); return true; }
    var hp = t.closest('[data-heenplek]'); if (hp) { plekHeen(hp.getAttribute('data-heenplek')); return true; }
    var dp = t.closest('[data-deelplek]'); if (dp) { var pk = mijnPlekken().filter(function (q) { return q.naam === dp.getAttribute('data-deelplek'); })[0]; if (pk) deelLink(pk.naam, S.plekLink(basisAdres(), pk), '#bewaard', 'Wie de link heeft, ziet waar deze plek is.', 'Deze link is te lang voor een QR-code. Stuur de link.'); return true; }
    if (pb) { plekBewaar(pb.getAttribute('data-kant'), pb.getAttribute('data-plekals')); return true; }
    return false;
  }
  function gpxOpen(tekst, bestand) {
    var g = S.leesGpx(tekst, bestand), zin = $('#bewaardZin');
    if (g.fout) { zin.textContent = g.fout; return Promise.resolve(false); }
    zin.textContent = 'Ik zoek de plekken langs deze route...';
    var vervoer = vNu().vervoer || vNu().bewaar;
    return Promise.all([laad(), maatLaad(), streekLaad()]).then(function (d) {
      var pl = plekkenLangs(d, g.lijn, g.cum, []), tot = g.cum[g.cum.length - 1];
      // van een lijn alleen weten we de afslagen niet: dat zeggen we, in plaats van ernaar te raden
      var x = S.maak({ naam: g.naam, vervoer: vervoer, lijn: g.lijn, cum: g.cum, stops: pl.stops, sm: pl.sm, afslagen: vervoer === 'varen' ? [] : [{ opMeter: 0, totMeter: tot, soort: 'kijk' }] });
      x.id = 'e-' + Date.now();
      return openRoute(x, bewaardOpen, 'Deze route komt uit jouw bestand. De lijn is niet veranderd.' + (g.dunner ? ' Er stonden heel veel punten in; ik gebruik er minder.' : '') + (vervoer === 'varen' ? '' : ' De afslagen weet ik niet: volg de lijn op de kaart.'));
    }).catch(function () { bewaardOpen(); zin.textContent = 'Deze route is nu niet te openen.'; return false; });
  }
  $('#fotoBestand').addEventListener('change', function () { fotoBinnen(this.files && this.files[0]); });
  $('#gpxBestand').addEventListener('change', function () {
    var f = this.files && this.files[0], veld = this; if (!f) return;
    if (f.size > S.MAX.gpx) { $('#bewaardZin').textContent = S.GPX_FOUT.groot; veld.value = ''; return; }
    f.text().then(function (t) { veld.value = ''; return gpxOpen(t, f.name); }, function () { $('#bewaardZin').textContent = S.GPX_FOUT.leeg; });
  });

  // ---- mijn plekken bij "Van … naar …": bovenaan in de lijst, met de laatste paar plekken die je koos
  function vulMijn() {
    var groepen = [['Mijn plekken', mijnPlekken()], ['Laatst gekozen', laatst()]];
    ['#vnVan', '#vnNaar', '#trVan', '#trNaar'].forEach(function (q) {
      var sel = $(q), nu = sel.value;
      Array.prototype.forEach.call(sel.querySelectorAll('optgroup.mijn'), function (g) { g.remove(); });
      sel.mijn = [];
      groepen.forEach(function (g) {
        if (!g[1].length) return;
        var og = el('optgroup', null, { class: 'mijn', label: g[0] });
        g[1].forEach(function (p) { og.appendChild(el('option', p.naam, { value: '__m' + sel.mijn.length })); sel.mijn.push(p); });
        sel.insertBefore(og, sel.querySelector('option[value=""]') ? sel.children[1] || null : sel.firstChild);
      });
      // de laatste groep staat nu bovenaan: Mijn plekken hoort eerst
      var gs = sel.querySelectorAll('optgroup.mijn'); if (gs.length === 2) sel.insertBefore(gs[1], gs[0]);
      sel.value = nu;
    });
  }
  function plekVraag(kant) {
    var vak = $(kant === 'van' ? '#vnVanPlek' : '#vnNaarPlek'), p = keuze[kant + 'Plek'], al = p && mijnPlekken().some(function (m) { return m.naam === p.naam || (m.lat === p.lat && m.lon === p.lon); });
    vak.hidden = !p || al || p.naam === LAATSTE_NAAM; if (vak.hidden) return;
    var namen = ['Thuis', 'Werk'].concat([HIER_NAAM, KAART_NAAM].indexOf(p.naam) < 0 ? [p.naam.split(',')[0]] : []);
    vak.replaceChildren.apply(vak, [el('span', 'Deze plek bewaren als:')].concat(namen.map(function (n) { return el('button', n, { type: 'button', 'data-plekals': n, 'data-kant': kant }); })));
  }
  function plekBewaar(kant, naam) {
    var p = keuze[kant + 'Plek']; if (!p) return;
    var goed = bewaarJson(PLEK_SLEUTEL, S.erbij(mijnPlekken(), { naam: naam, lat: p.lat, lon: p.lon }, 'naam', S.MAX.plekken));
    vulMijn(); vnEigen(kant, { naam: naam, lat: p.lat, lon: p.lon });
    var vak = $(kant === 'van' ? '#vnVanPlek' : '#vnNaarPlek');
    vak.replaceChildren(el('span', goed ? 'Bewaard. Hij staat voortaan bovenaan in de lijst.' : 'Bewaren lukte niet in deze browser.')); vak.hidden = false;
  }

  // ---- delen
  function basisAdres() { return location.origin + location.pathname; }
  function deelOpen(wat) {
    if (!wat) { if (RIT && RIT.uitLaatste) return; var x = ritSpul(); if (!x) return; wat = x.code ? { slug: RIT.r.slug } : { route: x }; }
    var van = SCHERMEN.filter(function (q) { return !$(q).hidden; })[0];
    var vast = wat.slug && data && data.routes.filter(function (q) { return q.slug === wat.slug; })[0];   // 678/635: de korte link met het nummer
    DEEL.wat = wat; DEEL.link = S.link(basisAdres(), vast ? { code: vast.code } : wat); DEEL.terug = van; $('#deelZin').textContent = ''; $('#deelKop').textContent = 'Deel deze route';
    laad().then(function (d) {
      var r = wat.slug && d.routes.filter(function (q) { return q.slug === wat.slug; })[0];
      DEEL.naam = r ? r.naam : wat.route.naam; DEEL.r = r || null; $('#deelNaam').textContent = DEEL.naam;
    });
    // past de hele link niet in een code die je nog kunt scannen, dan de lichte vorm; en anders alleen de link
    var qr = DEEL.link, kort = false;
    if (wat.route && qr.length > S.MAX.qr / 2) { qr = S.link(basisAdres(), { route: S.licht(wat.route) }); kort = true; }
    var past = qr.length <= S.MAX.qr && window.qrcode; DEEL.qr = past ? qr : '';
    $('#deelQr').hidden = !past;
    if (past) { var q = window.qrcode(0, qr.length > 500 ? 'L' : 'M'); q.addData(qr); q.make(); $('#deelQr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); }
    $('#deelUitleg').textContent = (past ? 'Laat de ander deze code scannen met de camera.' + (kort ? ' In de code zitten geen straatnamen, in de link wel.' : '') : 'Deze route is te lang voor een QR-code. Stuur de link.') + (wat.route ? ' Wie de link heeft, ziet waar deze route begint en eindigt.' : '');
    $('[data-knop="deelStuur"]').hidden = !navigator.share; $('[data-knop="deelGpx"]').hidden = false;
    SCHERMEN.forEach(function (s) { $(s).hidden = s !== '#deel'; }); window.scrollTo(0, 0);
  }
  function deelTerug() { $('#deel').hidden = true; $(DEEL.terug || '#start').hidden = false; window.scrollTo(0, 0); if (DEEL.terug === '#rit' && RIT && RIT.kaart) RIT.kaart.invalidateSize(false); }
  function deelStuur() {   // meteen in de tik: anders weigert een iPhone
    navigator.share({ title: 'Luisterroute', text: DEEL.naam || 'Luisterroute', url: DEEL.link }).then(function () {}, function (e) { if (e && e.name !== 'AbortError') $('#deelZin').textContent = 'Sturen lukte niet. Kopieer de link.'; });
  }
  function deelKopie() {
    var klaar = function () { $('#deelZin').textContent = 'De link is gekopieerd.'; }, mis = function () {
      var t = el('textarea', null, { readonly: '' }), goed = false; t.value = DEEL.link; document.body.appendChild(t); t.select();
      try { goed = document.execCommand('copy'); } catch (e) { goed = false; }
      t.remove(); if (goed) klaar(); else $('#deelZin').textContent = 'Kopieren lukte niet in deze browser.';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(DEEL.link).then(klaar, mis); else mis();
  }
  function deelGpx() {
    laad().then(function (d) {
      var r = DEEL.r, x = r ? null : S.schoonRoute(DEEL.wat.route);
      var lijn = r ? K.lijnVan(r.lijn) : x.lijn, pl = r ? r.stops.map(function (id) { return d.stops.filter(function (s) { return s.id === id; })[0]; }).filter(Boolean).map(function (s) { return { naam: naamVan(s), lat: s.lat, lon: s.lon }; }) : x.plekken;
      var a = el('a', null, { download: S.bestandsnaam(DEEL.naam) }), url = URL.createObjectURL(new Blob([S.gpx(DEEL.naam, lijn, pl)], { type: 'application/gpx+xml' }));
      a.href = url; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
      $('#deelZin').textContent = 'Het bestand staat bij je downloads.';
    });
  }
  // Binnen met een gedeelde link: het hekje gaat meteen uit het adres, zodat herladen hem niet nog eens opent.
  function linkOpen() {
    // 678/673: tijdens een rit EN tijdens de overtocht doet een link niets: hij zou het verhaal en het meelopen zomaar stoppen
    var bezet = function () { return !!(RIT && RIT.loopt) || VEER.loopt; };
    var et = /^#tocht=(.*)$/.exec(location.hash);
    if (et && !bezet()) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* dan blijft hij staan */ } tochtLink(et[1]); return; }
    var pin = window.Trekkerroute.leesPin(location.hash);
    if (pin && !bezet()) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* dan blijft hij staan */ } plekKrijg(pin); return; }
    if (location.hash === '#speurtocht') {
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* dan blijft hij staan */ }
      if (!bezet()) { if (voertuigNu !== 'lopen') toonVoertuig('lopen'); speurOpen(); }
      return;
    }
    var naar = S.leesNaar(location.hash);
    if (naar !== null && !bezet()) { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* dan blijft hij staan */ } if (naar) naarKrijg(naar); return; }
    var w = S.leesLink(location.hash); if (!w) return;
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { /* dan blijft hij staan */ }
    var mis = function (z) { toonVoertuig(voertuigNu || 'lopen'); meld(z); };
    if (bezet()) return;
    if (w.stuk) { mis('Deze link klopt niet meer. Vraag de ander om hem opnieuw te sturen.'); return; }
    if (w.route) { w.route.id = 'e-' + Date.now(); openRoute(w.route, function () { $('#start').hidden = false; window.scrollTo(0, 0); }, 'Deze route kreeg je via een link.').catch(function () { mis('Deze route is nu niet te openen.'); }); return; }
    laad().then(function (d) {
      var r = d.routes.filter(function (q) { return w.code ? q.code.toUpperCase() === w.code : q.slug === w.slug; })[0];
      if (!r) { mis('Deze route is er niet meer.'); return; }
      if (!V.routeBij(voertuigNu, r.code)) toonVoertuig(V.vanRoute(r.code));
      toonPagina('r', r.slug);
    }, function () { mis('De route is nu niet te laden. Probeer het zo nog eens.'); });
  }
  // Een plek uit een link (ook uit de gewone trekkerroute): hij wordt je bestemming, bij het voertuig dat je koos of nog kiest.
  var KREEG = null;
  function plekKrijg(p) {
    KREEG = { naam: S.schoonNaam(p.naam) || 'Plek uit een link', lat: p.lat, lon: p.lon };
    if (!voertuigNu || voertuigNu === 'boot') { toonVoertuig(''); $('#kiesZin').textContent = 'Je kreeg een plek: ' + KREEG.naam + '. Kies hoe je erheen gaat.'; return; }
    kreegZet();
  }
  // 678/621: een link met een doel. De tekst staat klaar in het zoekveld; zoeken gebeurt pas na jouw tik op Zoek.
  var KREEG_NAAR = '';
  function naarKrijg(tekst) {
    KREEG_NAAR = tekst;
    if (!voertuigNu || voertuigNu === 'boot' || voertuigNu === 'ov') { toonVoertuig(''); $('#kiesZin').textContent = 'Je kreeg een doel. Kies hoe je erheen gaat.'; return; }
    kreegZet();
  }
  function naarZet() {
    var t = KREEG_NAAR; if (!t || !voertuigNu || voertuigNu === 'boot' || voertuigNu === 'ov') return;
    KREEG_NAAR = '';
    var bord = voertuigNu === 'trekker' || voertuigNu === 'scooter', veld = bord ? '#trNaarZoek' : '#vnNaarZoek';
    toonVoertuig(voertuigNu); if (!bord) maatOpen('vannaar');
    $(veld).value = t;
    $(bord ? '#trNaarUit' : '#vnNaarUit').textContent = 'Tik op Zoek.';
    $(veld).scrollIntoView({ block: 'center' });
    // 678/629: staat die plaats gewoon in de lijst, dan is hij meteen gekozen en hoef je niet te zoeken
    laad().then(function () {
      var sel = $(bord ? '#trNaar' : '#vnNaar'), o = Array.prototype.filter.call(sel.options, function (x) { return x.value && x.value !== EIGEN_PLEK && x.textContent.trim().toLowerCase() === t.trim().toLowerCase(); })[0];
      if (!o || $(veld).value !== t) return;
      sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true }));
      $(veld).value = ''; $(bord ? '#trNaarUit' : '#vnNaarUit').textContent = '';
    }, function () { /* zonder lijst zoek je hem zelf */ });
  }
  function kreegZet() {
    naarZet();
    var p = KREEG; if (!p || !voertuigNu || voertuigNu === 'boot') return; KREEG = null;
    if (voertuigNu === 'trekker' || voertuigNu === 'scooter') { toonVoertuig(voertuigNu); laad().then(function () { trEigen('naar', p); }); return; }
    toonVoertuig(voertuigNu); maatOpen('vannaar'); laad().then(function () { vnEigen('naar', p); });
  }
  // ---- 678/585: de veerpont. Je stuurt niet, dus er is geen route en geen kaart: een balk met hoe ver je bent, en verhalen die bij het
  // water passen. Je plek (na Start) blijft op de telefoon; zonder plek gaat de gids verder op de tijd. Alles is geladen voor Start.
  var VR = window.LRVeer, VEER = { loopt: false, doel: '' }, VEER_KEER = 'lrnieuw_veer', VEER_TIK_MS = window.__lrVeerTikMs || 5000, VEER_RUST_MS = window.__lrVeerRustMs || 100000, VEER_OUD_MS = 90000;
  var BOOTJE = '<svg viewBox="0 0 44 36" aria-hidden="true"><path d="M4 22h36l-6 10H10z" fill="var(--blauw)"/><path d="M12 22v-9h16l4 9z" fill="var(--vel)" stroke="var(--blauw)" stroke-width="2"/><path d="M18 13V6h6v7" fill="#E07B00" stroke="var(--blauw)" stroke-width="2"/></svg>';
  function veerNu() { return Date.now() + (window.__lrVeerSchuif || 0); }
  function veerLaad() { return VEER.data ? Promise.resolve(VEER.data) : haal('veerpont.json').then(function (d) { VEER.data = d; return d; }); }
  function veerDeel(id) { ['#veerKies', '#veerKlaar', '#veerVaart', '#veerAan'].forEach(function (q) { $(q).hidden = q !== id; }); $('#veerTerug').hidden = id === '#veerVaart'; window.scrollTo(0, 0); }
  function veerOpen() { naarScherm('#veer'); veerDeel('#veerKies'); veerLaad().catch(function () { /* na de keuze proberen we het nog eens */ }); }
  function veerTerug() { if (VEER.loopt) return; if (!$('#veerKlaar').hidden) { helemaalStil(); veerDeel('#veerKies'); return; } $('#veer').hidden = true; $('#start').hidden = false; window.scrollTo(0, 0); }
  function veerKies(doel) {
    if (!VR.goedDoel(doel)) return;
    VEER.doel = doel; $('#veerKop').textContent = 'Naar ' + VR.KADES[doel].naam; $('#veerStand').textContent = 'De verhalen laden...'; $('[data-knop="veerStart"]').disabled = true; veerDeel('#veerKlaar');
    veerLaad().then(function (d) { $('#veerStand').textContent = 'Er staan ' + d.verhalen.length + ' verhalen klaar op je telefoon.'; $('[data-knop="veerStart"]').disabled = false; },
      function () { $('#veerStand').textContent = 'De verhalen zijn nu niet te laden. Probeer het zo nog eens.'; });
  }
  function veerBewaar(nu) { VEER.bewaardT = nu; bewaarJson(VEER_NU, { doel: VEER.doel, begon: VEER.begon, laatst: VEER.zagPlek ? VEER.laatst : null, nu: VEER.nu, half: VEER.half, eind: VEER.eind, nog: VEER.nog }); }
  function veerStart(oud) {   // `oud`: de app ging dicht tijdens de overtocht; dan gaan we daar verder
    oud = oud && oud.begon ? oud : null;
    spelerKlaar();
    if (!VEER.data || VEER.loopt) return;
    INST.stil = false; var keer = leesJson(VEER_KEER) || {}, ids = VEER.data.verhalen.map(function (x) { return x.id; });
    VEER.loopt = true; VEER.begon = veerNu(); VEER.plek = null; VEER.nu = []; VEER.keer = VR.schoonKeer(keer.keer, ids); VEER.beurt = VR.schoonKeer(keer, ['beurt']).beurt || 0; VEER.v = null; VEER.verhaal = null; VEER.half = false; VEER.eind = false; VEER.klaarT = 0; VEER.leesTot = 0; VEER.zagPlek = false; VEER.kade = VEER.bij = VEER.terug = null; VEER.nog = oud && oud.nog > 0 ? oud.nog : 0;
    if (oud) {
      VEER.begon = oud.begon; VEER.half = oud.half === true; VEER.eind = oud.eind === true; VEER.eindT = veerNu(); VEER.beurt = Math.max(0, VEER.beurt - 1); VEER.nu = (Array.isArray(oud.nu) ? oud.nu : []).filter(function (id) { return ids.indexOf(id) >= 0; });
      if (oud.laatst && oud.laatst.deel >= 0 && oud.laatst.deel <= 1 && oud.laatst.t > 0) { VEER.laatst = { deel: oud.laatst.deel, t: oud.laatst.t }; VEER.zagPlek = true; }
    }
    var hallo = oud ? 'We gaan verder met de overtocht.' : 'Goede vaart. Het eerste verhaal komt als we uit de haven zijn.';
    bewaarJson(VEER_KEER, { beurt: VEER.beurt + 1, keer: VEER.keer });
    $('#veerVaartKop').textContent = 'Onderweg naar ' + VR.KADES[VEER.doel].naam; $('#veerBegin').textContent = VR.KADES[VR.anders(VEER.doel)].naam; $('#veerEind').textContent = VR.KADES[VEER.doel].naam; $('#veerBoot').innerHTML = BOOTJE;
    $('#veerVerhaal').hidden = true; $('#veerVraag').hidden = true; $('#veerZin').textContent = hallo;
    veerDeel('#veerVaart'); $('[data-knop="veerEr"]').hidden = true; veerGeluidToon(); terugVast(); rijdtToon(); schermVraag(); zeg(hallo);
    if (navigator.geolocation) VEER.kijk = navigator.geolocation.watchPosition(function (pos) {
      var c = pos && pos.coords; if (!VEER.loopt || !c || typeof c.latitude !== 'number' || typeof c.longitude !== 'number' || c.accuracy > 2000) return;
      VEER.plek = { lat: c.latitude, lon: c.longitude, t: veerNu() };
      var v = c.accuracy <= VEER_GOED_M && VR.voortgang(VEER.plek, VEER.doel);   // een onnauwkeurige plek telt niet mee, en breekt de rij ook niet af
      if (c.accuracy <= VEER_GOED_M) { veerRij('kade', !!v && v.nogM < VEER_KADE_M, VEER.plek.t); veerRij('bij', !!v && VR.bijna(v), VEER.plek.t); if (v && !VR.bijna(v)) VEER.nog = 0; }   // een goede plek op het water: daarna telt de kade weer gewoon
    }, function () { /* dan op de tijd */ }, { enableHighAccuracy: true, maximumAge: 10000 });
    VEER.klok = setInterval(veerTik, VEER_TIK_MS); veerBewaar(veerNu()); veerTik();
  }
  function veerStop() {
    if (!VEER.loopt) return;
    VEER.loopt = false; wisSleutel(VEER_NU); clearInterval(VEER.klok); if (VEER.kijk != null && navigator.geolocation) navigator.geolocation.clearWatch(VEER.kijk);
    VEER.kijk = null; VEER.plek = null; helemaalStil(); schermLos(); rijdtToon();
  }
  function veerAf() { veerStop(); $('#veer').hidden = true; $('#start').hidden = false; verderToon(); window.scrollTo(0, 0); }
  function veerWaar() {
    var nu = veerNu(), v = VEER.plek && nu - VEER.plek.t < VEER_OUD_MS ? VR.voortgang(VEER.plek, VEER.doel) : null;
    if (v) { VEER.laatst = { deel: v.deel, t: nu }; VEER.zagPlek = true; return v; }
    // op de tijd: vanaf het laatste punt dat we zeker wisten, anders vanaf het begin
    var l = VEER.zagPlek ? VEER.laatst : { deel: 0, t: VEER.begon };
    return VR.opTijd(l.deel * VR.MINUTEN + (nu - l.t) / 60000);
  }
  function veerPraat() { return klinkt() || !!(window.speechSynthesis && window.speechSynthesis.pending) || Date.now() < VEER.leesTot; }
  function veerTik() {
    if (!VEER.loopt) return;
    var v = VEER.v = veerWaar(), naam = VR.KADES[VEER.doel].naam;
    $('#veerBoot').style.left = (v.deel * 100).toFixed(1) + '%';
    $('#veerNog').textContent = VR.bijna(v) ? 'We zijn bijna in ' + naam + '.' : 'Nog ongeveer ' + VR.minutenNog(v) + ' minuten.' + (v.geschat && veerNu() - VEER.begon > 120000 ? ' Ik weet niet precies waar je bent; dit is op de tijd.' : '');
    if (!(veerNu() - VEER.bewaardT < 60000)) veerBewaar(veerNu());
    if (VEER.eind) $('[data-knop="veerEr"]').hidden = false;   // 678/861: ook zonder plek kun je zelf zeggen dat je er bent
    if (veerPraat()) { VEER.klaarT = veerNu(); return; }
    if (VR.bijna(v)) {
      // 678/867: je zei net "We varen nog": dan tien minuten geen eindscherm en geen "We zijn bijna", anders vroeg hij het voor de kade elke twintig tellen. De knop "We zijn er" staat er wel
      if (veerNu() - VEER.nog < EIND_UIT_MS) { if (!VEER.eind) { VEER.eind = true; VEER.eindT = veerNu(); $('[data-knop="veerEr"]').hidden = false; } return; }
      if (!VEER.eind) { VEER.eind = true; VEER.eindT = veerNu(); veerZin('We zijn bijna in ' + naam + '. Denk aan je spullen en je fiets.'); }
      // 678/861: echt aan de kade (of al tien minuten vlakbij, gemeten): dan komt het eindscherm vanzelf. Nooit op een geschatte tijd, nooit op een enkele plek, en niet eerder dan je er kunt zijn.
      else if (!v.geschat && veerNu() - VEER.begon >= VEER_MIN_VAART_MS && (veerZeker('kade') || veerNu() - VEER.eindT > EIND_UIT_MS && veerZeker('bij'))) veerEr();
      return;
    }
    if (!VEER.half && v.deel >= 0.5) { VEER.half = true; veerZin('We zijn halverwege. Nog ongeveer ' + VR.minutenNog(v) + ' minuten tot ' + naam + '.'); return; }
    if (VR.rust(v) || (VEER.nu.length && veerNu() - VEER.klaarT < VEER_RUST_MS)) return;
    veerVolgende(v);
  }
  // Zeker: minstens drie metingen van 100 meter of beter, na elkaar, over minstens twintig tellen. De overtocht is 21 km: binnen een half uur ben je er niet.
  var VEER_KADE_M = 300, VEER_GOED_M = 100, VEER_METINGEN = 3, VEER_METING_MS = 20000, VEER_MIN_VAART_MS = window.__lrVeerMinMs || 30 * 60000;
  function veerRij(k, ja, t) { if (!ja) VEER[k] = null; else if (!VEER[k]) VEER[k] = { n: 1, van: t, tot: t }; else { VEER[k].n++; VEER[k].tot = t; } }
  function veerZeker(k) { var x = VEER[k]; return !!x && x.n >= VEER_METINGEN && x.tot - x.van >= VEER_METING_MS; }
  // Toch nog niet aan? Terug naar de overtocht waar je was. De plek die het eindscherm gaf vergeten we: we rekenen weer op de tijd tot er een nieuwe is.
  function veerVaarNog() { var w = VEER.terug; if (!w || VEER.loopt) return; w.nog = veerNu(); naarScherm('#veer'); veerStart(w); }
  function veerEr() {
    if (!VEER.loopt) return;
    var n = VEER.nu.length, naam = VR.KADES[VEER.doel].naam;
    VEER.terug = { doel: VEER.doel, begon: VEER.begon, laatst: null, nu: VEER.nu.slice(), half: VEER.half, eind: false };
    veerStop(); $('#veerAanZin').textContent = 'Je bent in ' + naam + '.' + (n === 1 ? ' Onderweg kwam er 1 verhaal voorbij.' : n ? ' Onderweg kwamen er ' + n + ' verhalen voorbij.' : ''); veerDeel('#veerAan');
  }
  function veerZin(t) { $('#veerZin').textContent = t; if (magKlinken('verhaal')) zeg(t); VEER.klaarT = veerNu(); }
  function veerWeg() { var w = {}; VEER.data.verhalen.forEach(function (x) { if (gemeld['veer-' + x.id + '#0'] || over['veer-' + x.id + '#0']) w[x.id] = 1; }); return w; }
  function veerVolgende(v) {
    var x = VR.kies(VEER.data.verhalen, v, VEER.doel, { nu: VEER.nu, keer: VEER.keer, beurt: VEER.beurt, soort: VEER.verhaal && VEER.verhaal.soort, weg: veerWeg() });
    if (!x) return false;
    VEER.nu.push(x.id); VEER.keer[x.id] = (VEER.keer[x.id] || 0) + 1; bewaarJson(VEER_KEER, { beurt: VEER.beurt + 1, keer: VEER.keer });
    VEER.verhaal = x; veerToon(x); veerBewaar(veerNu()); return true;
  }
  function veerToon(x) {
    var k = VR.kant(x.kant, VEER.doel), t = driet(x.tekst);
    $('#veerZin').textContent = ''; $('#veerVerhaal').hidden = false; eigenTekst($('#veerNaam'), driet(x.naam)); $('#veerKant').textContent = k; $('#veerKant').hidden = !k; eigenTekst($('#veerTekst'), t);
    $('#veerBron').replaceChildren('Bron: ', el('span', x.bron.join(', '), { 'data-eigen': '' })); veerZeg();
  }
  function veerZeg() {
    var x = VEER.verhaal; if (!x) return;
    var t = SP.een(x.tekst, TL.taal()), k = VR.kant(x.kant, VEER.doel); TEKSTTAAL[t] = TL.taal();
    if (!magKlinken('verhaal')) { VEER.leesTot = Date.now() + (window.__lrLeesMs || I.leesMs(t)); return; }
    VEER.leesTot = 0; stil(); if (k) telefoonStem(k);
    startVerhaal('veer-' + x.id + '#0', t, k ? { naAfslag: Date.now() + Math.max(2500, k.length * 90 / tempoNu()), hervat: true } : null);   // de opname wacht tot de kant gezegd is: nooit twee stemmen tegelijk
  }
  function veerAnder() {
    var x = VEER.verhaal; if (!x) return;
    over['veer-' + x.id + '#0'] = 1; bewaarJson(OVER_SLEUTEL, over); helemaalStil(); VEER.leesTot = 0;
    if (!VEER.v || VR.rust(VEER.v) || !veerVolgende(VEER.v)) { $('#veerVerhaal').hidden = true; $('#veerZin').textContent = 'Er is nu geen ander verhaal. Straks weer.'; }
  }
  function veerFout() {
    var x = VEER.verhaal; if (!x) return;
    gemeld['veer-' + x.id + '#0'] = 'feit'; bewaarGemeld(); helemaalStil(); VEER.leesTot = 0; $('#veerVerhaal').hidden = true; $('#veerZin').textContent = 'Dank je. Dit verhaal hoor je op dit toestel niet meer.'; VEER.klaarT = veerNu();
  }
  function veerGeluidToon() { zetSchakel('veerGeluid', !INST.stil); }
  function veerGeluid() { INST.stil = !INST.stil; if (INST.stil) { helemaalStil(); VEER.leesTot = 0; } veerGeluidToon(); }
  window.addEventListener('hashchange', linkOpen);

  // ---- onderweg: hoe ver nog, hoe laat ben je er, en de rit bewaren
  function ritTel(plek, u) {
    if (!RIT.loopt || RIT.ov) return;
    var nu = Date.now(), rest = RIT.cum[RIT.cum.length - 1] - u.voortgang;
    RIT.gemeten = S.meet(RIT.gemeten, plek, nu);
    gedaanTel(u);
    var tw = u.vanRoute && RIT.terugweg; if (tw) rest = Math.max(0, tw.lang - (tw.opM || 0)) + RIT.cum[RIT.cum.length - 1] - tw.aanM;   // 678/790: eerst de weg terug, dan de rest van de route
    var z = (u.vanRoute && !tw) || RIT.vrij ? '' : S.aankomst(rest, RIT.gemeten, RIT.trekker ? RIT.trekker.meters / Math.max(60, RIT.trekker.minuten * 60) : A.SNELHEID[rijdtAls()], nu), v = instel('snelheid') === 'aan' ? S.kmu(plek.snelheid) : '';
    if (voertuigNu === 'boot') { bootToon(u, rest, nu); v = z = ''; }
    var w = RIT.trekker && !u.vanRoute ? TR.wegNu(RIT.trekker.wegen, u.voortgang) : null, delen = [];   // 678/627: de straat waar je nu rijdt, en of die alleen voor landbouwverkeer is
    if (w && (w.straat || w.alleen)) {
      var s = el('span', null, { id: 'ritWeg' });
      if (w.straat) s.appendChild(el('b', w.straat, { 'data-eigen': '', lang: 'nl' }));
      if (w.straat && w.alleen) s.appendChild(document.createTextNode(' '));
      if (w.alleen) s.appendChild(el('span', 'Alleen landbouwverkeer.', { class: 'landbouw' }));
      delen.push(s);
    }
    if (v || z) delen.push(el('span', [v, z].filter(Boolean).join(' · ')));
    $('#ritAan').replaceChildren.apply($('#ritAan'), delen); $('#ritAan').hidden = !delen.length;
    if (nu - RIT.bewaardT >= LOPEND_ELKE_MS) { RIT.bewaardT = nu; lopendBewaar(nu); }
  }
  // 678/634: HET SCHERM VAN DE BOOT. Geen afslagen: de naam van de vaarroute, hoe hard je gaat, en hoe ver het nog is tot het eind, langs de
  // getekende vaarroute. We rekenen nooit zelf een vaarlijn uit. Ben je niet op de route (of is er geen), dan staat er geen afstand.
  function bootToon(u, rest, nu) {
    var v = typeof RIT.snelheid === 'number' ? Math.round(RIT.snelheid * 3.6) : null;
    $('#bootNaam').textContent = RIT.naam || '';
    $('#bootSnelRij').hidden = v === null || v > 250; $('#bootSnel').textContent = v === null ? '' : String(v);
    var z = u.vanRoute || RIT.vrij ? '' : S.aankomst(rest, RIT.gemeten, O.BOOT_MS, nu);
    $('#bootRest').textContent = z; $('#bootRest').hidden = !z;
    $('#ritBoot').hidden = false;
  }
  // Op de boot telt het volgende VERHAAL dat je echt gaat horen, niet de volgende plek.
  function bootVerhaalZin(u) {
    var s = null; verhaalStops().forEach(function (x) { if (x.meter > u.voortgang && (!s || x.meter < s.meter)) s = x; });
    if (!s) return 'Er komt op deze route geen verhaal meer.';
    var stop = RIT.stops.filter(function (x) { return x.id === s.id; })[0];
    return 'Volgende verhaal: ' + schermNaam(stop) + ', ' + K.afstandTekst(s.meter - u.voortgang) + '.';
  }
  // 678/625: bij een vaste route onthouden we welk deel je al deed (meters langs de route, op dit toestel).
  var GEDAAN_SLEUTEL = 'lrnieuw_gedaan', GEDAAN_WIS = '';
  function gedaanAlles() { var x = leesJson(GEDAAN_SLEUTEL); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; }
  function gedaanTel(u) {
    if (!RIT.r || RIT.maat || RIT.bew || RIT.vrij || !RIT.r.lijn || instel('ritten') !== 'aan') return;
    if (u.vanRoute) { RIT.gedaanVorige = null; return; }
    var cum = (RIT.voorStop || RIT).cum, tot = cum[cum.length - 1], m = Math.min(tot, zonderStop(u.voortgang)); if (RIT.om) m = tot - m;
    if (RIT.gedaanVorige != null) RIT.deed = S.stukErbij(RIT.deed || S.schoonStukken(gedaanAlles()[RIT.r.code], tot), RIT.gedaanVorige, m);
    RIT.gedaanVorige = m;
  }
  function gedaanBewaar() {
    if (!RIT.deed || !RIT.deed.length) return;
    var x = gedaanAlles(); x[RIT.r.code] = RIT.deed; bewaarJson(GEDAAN_SLEUTEL, x);
  }
  // -> null (niets gedaan) of { zin, balk }. De balk zegt het met vorm: vol = gedaan, leeg met stippelrand = nog niet.
  function gedaanVak(code, paren) {
    var l = K.lijnVan(paren), cum = K.cumulatief(l), tot = cum[cum.length - 1], st = S.schoonStukken(gedaanAlles()[code], tot);
    if (!st.length) return null;
    var vak = el('div', null, { class: 'gedaan' }), balk = el('div', null, { class: 'gedaanBalk', 'aria-hidden': 'true' });
    st.forEach(function (s) { var i = el('i'); i.style.left = (s[0] / tot * 100).toFixed(2) + '%'; i.style.width = Math.max(1, (s[1] - s[0]) / tot * 100).toFixed(2) + '%'; balk.appendChild(i); });
    vak.appendChild(el('p', 'Al gedaan: ' + kmTekst(S.stukkenMeter(st)) + ' van ' + kmTekst(tot) + ' km.'));
    vak.appendChild(balk);
    return vak;
  }
  function gedaanWis(code) {
    if (GEDAAN_WIS !== code) { GEDAAN_WIS = code; pagOpnieuw(); return; }
    var x = gedaanAlles(); delete x[code]; GEDAAN_WIS = ''; bewaarJson(GEDAAN_SLEUTEL, x); pagOpnieuw();
  }
  // ---- 678/623: JE EIGEN KLOK (klok.js rekent). Alleen lopen en fietsen, alleen als je hem aanzette bij Instellingen. Je ziet hem achter Meer, aan het eind en
  // bij Mijn ritten. Hij praat nooit, vergelijkt nooit, en blijft op dit toestel.
  var KL = window.LRKlok;
  function klokMag() { return KL.kan(voertuigNu) && instel('klok') === 'aan'; }
  function klokZet() {   // bij Start, en als je de schakelaar onderweg omzet
    if (!RIT || !RIT.loopt || RIT.trekker || RIT.ov) return;
    if (!klokMag()) RIT.klok = null; else if (!RIT.klok) RIT.klok = KL.begin(Date.now(), RIT.klokOud);
    RIT.klokOud = null; klokToon();
  }
  function klokZin() { return 'Eigen klok: ' + S.duur(KL.totaal(RIT.klok, Date.now()) / 1000) + '.'; }
  function klokToon() {
    var p = $('#ritKlok'), k = RIT && RIT.klok, l = KL.laatste(k); p.hidden = !k; if (!k) return;
    p.textContent = klokZin() + (l ? ' Laatste stop: ' + l.naam + ', na ' + S.duur(l.ms / 1000) + '.' : '');
  }
  // 678/673: wat er nog in de rij stond gaat mee, anders klinkt het na herladen nooit meer: de plek telt dan al als gehad. Alleen nummers, geen tekst. De verhalen
  // van onderweg niet: die mogen ook tijdens de rit al vervallen.
  function wachtPak() {
    var uit = (RIT.wacht || []).filter(function (w) { return !w.s.extra; }).map(function (w) { return [w.s.id, sleutelVan(w.s, w.v)]; }), p = RIT.navAlleen && STEM.houd && STEM.houd.punt;
    // 678/767: het verhaal dat wacht tot je terug bent op de route gaat na herladen ook niet verloren: het staat vooraan
    if (p && p.sleutel && RIT.stop && !RIT.stop.extra) uit.unshift([RIT.stop.id, p.sleutel]);
    return uit;
  }
  function wachtTerug(l) {
    var rij = [];
    (Array.isArray(l) ? l : []).forEach(function (p) {
      var s = p && RIT.stops.filter(function (q) { return q.id === p[0]; })[0];
      var v = s && s.verhalen.filter(function (x) { return sleutelVan(s, x) === p[1] && (!x.status || x.status === 'goedgekeurd') && magVerhaal(s, x); })[0];
      if (v) rij.push({ s: s, v: v });
    });
    if (!rij.length) return;
    RIT.wacht = rij; if (!RIT.wachtKlok) RIT.wachtKlok = setInterval(wachtTik, WACHT_TIK_MS); toonWacht();
  }
  // 678/703: de trekker en de scooter: niet de lijn maar waar je heen ging en met welke maten. Na herladen rekent hij opnieuw vanaf waar
  // je dan bent. Ben je bij heen-en-terug al gekeerd, dan is verder gaan: terug naar het begin.
  var TR_NU = 'lrnieuw_tr_nu', BEGIN_NAAM = 'Begin van je rit';
  function trNuBewaar(nu) {
    var u = RIT.trekker, n = RIT.trNamen, kort = function (p) { return { naam: p.naam === HIER_NAAM || p.naam === LAATSTE_NAAM ? BEGIN_NAAM : p.naam, lat: p.lat, lon: p.lon }; };
    if (!n) return;
    if (u.terug && !RIT.gekeerd) {
      if (RIT.keerVan !== RIT.lijn) { var beste = 1e9; RIT.keerVan = RIT.lijn; RIT.lijn.forEach(function (q, i) { var d = K.afstandM(n.naar, q); if (d < beste - 1) { beste = d; RIT.keerM = RIT.cum[i]; } }); }
      if (RIT.voortgang > RIT.keerM + 100) RIT.gekeerd = true;
    }
    var keuze = RIT.vraag.keuze, doel = RIT.gekeerd ? kort(n.van) : kort(n.naar);
    bewaarJson(TR_NU, { t: nu, v: u.soort === 'trekker' ? 'trekker' : 'scooter', naam: doel.naam, naar: doel, terug: !!RIT.vraag.terug && !RIT.gekeerd, keuze: keuze });
  }
  function trNu() {
    var x = leesJson(TR_NU), nu = Date.now();
    return x && x.v === voertuigNu && x.keuze && nu - x.t >= -60000 && nu - x.t < VRIJ_MS && S.schoonPlekken([x.naar]).length === 1 ? x : null;
  }
  function trVerder(x) {
    var k = x.keuze;
    if (x.v === 'scooter') { if (TR.scooter(k.soort)) scooterKies(k.soort); } else {
      var eigen = tr.combis; delete tr.kentekenWeet; Object.assign(tr, TR.schoonTrekker(k)); tr.combis = eigen;
      tr.onzeker = k.onzeker === true; tr.lading = k.lading === true || k.lading === false ? k.lading : null;
    }
    tr.terug = x.terug === true; trTeken(); trEigen('naar', S.schoonPlekken([x.naar])[0]);
    var geldt = wachtMerk();
    plekHier($('#trVanUit'), function (p) { if (!geldt()) return; trEigen('van', p); trMaak().then(function (goed) { if (goed) ritStart(); }); });
  }
  function lopendBewaar(nu) {
    if (RIT.trekker) { trNuBewaar(nu); return; }
    if (RIT.vrij) { bewaarJson(VRIJ_SLEUTEL, { t: nu, v: voertuigNu, gehad: Object.keys(RIT.gehad), wacht: wachtPak(), klok: KL.pak(RIT.klok, nu) }); return; }
    gedaanBewaar();
    // 678/673: andersom is dezelfde vaste route de andere kant op: bewaren met zijn nummer, niet als losse lijn (dan vielen de verhalen van onderweg weg)
    var x = RIT.om && RIT.r && !RIT.bew ? { code: RIT.r.code, om: true } : ritSpul(); if (!x) return;
    bewaarJson(LOPEND_SLEUTEL, { t: nu, begin: RIT.begon, code: x.code, om: x.om, route: x.code ? undefined : ritVers(), naam: RIT.naam, voortgang: Math.round(x.code ? zonderStop(RIT.voortgang) : RIT.voortgang), gehad: Object.keys(RIT.gehad), wacht: wachtPak(), klok: KL.pak(RIT.klok, nu), vragen: RIT.vragen ? { sp: RIT.sp, bij: RIT.spBij } : undefined });
  }
  // Bewaard wordt hoe ver je op de ROUTE bent; de meters van een uitstapje tellen niet mee (na herladen is dat er niet meer).
  function zonderStop(m) { var o = RIT.vast && RIT.voorStop; if (!o || m <= o.m) return m; return Math.max(o.m, m - (RIT.cum[RIT.cum.length - 1] - o.cum[o.cum.length - 1])); }
  // Na een nieuwe route (van de route af, een tussenstop) hoort de lijn van NU erin.
  function ritVers() { if (RIT.spulVan !== RIT.lijn) { if (RIT.spulVan) RIT.spul = null; RIT.spulVan = RIT.lijn; } return ritSpul(); }
  function ritAf() {   // de rit is klaar of gestopt
    if (!RIT.loopt) return;
    if (RIT.r && !RIT.maat && !RIT.bew) gedaanBewaar();
    wisSleutel(LOPEND_SLEUTEL); wisSleutel(VRIJ_SLEUTEL); wisSleutel(OV_NU); wisSleutel(TR_NU);
    if (instel('ritten') !== 'aan') return;
    var r = S.maakRit(RIT.gemeten, RIT.begon, Date.now(), RIT.naam, voertuigNu, RIT.gehoordNamen || []);
    if (r && RIT.klok) r.k = KL.pak(RIT.klok, Date.now());
    if (r) bewaarJson(RIT_SLEUTEL, S.erbij(S.schoonRitten(leesJson(RIT_SLEUTEL)), r, 't', S.MAX.ritten));
  }
  function lopend() { return S.hervat(leesJson(LOPEND_SLEUTEL), Date.now()); }
  // 678/612: waar was je mee bezig toen de app dichtging? Een rit, "Vertel onderweg", de veerpont of een speurtocht (de groepstocht, je eigen of een uit een link).
  // `ja` gaat verder, `nee` vraagt het niet meer.
  var VRIJ_SLEUTEL = 'lrnieuw_vrij', VEER_NU = 'lrnieuw_veer_nu', TOCHT_NU = 'lrnieuw_tocht_nu', OV_NU = 'lrnieuw_ov_nu', OV_MS = 2 * 3600000, VRIJ_MS = 6 * 3600000, VEER_MS = 100 * 60000;
  function wisSleutel(k) { try { localStorage.removeItem(k); } catch (e) { /* niets te wissen */ } }
  function bezigMet() {
    var nu = Date.now(), x = lopend(), v, w, t;
    // 678/703: op het trekkerscherm alleen de trekkerrit; die van een ander voertuig staat op het gewone startscherm
    if (voertuigNu === 'trekker' || voertuigNu === 'scooter') {
      var r = trNu();
      return r ? { zin: 'Je was nog onderweg naar ' + r.naam + '.', knop: 'Ga verder met je rit', nee: function () { wisSleutel(TR_NU); }, ja: function () { trVerder(r); } } : null;
    }
    if (x) return { zin: 'Je was nog onderweg: ' + x.naam + '.', knop: 'Ga verder met je rit', ja: function () { ritVerder(x); }, nee: function () { wisSleutel(LOPEND_SLEUTEL); } };
    v = leesJson(VRIJ_SLEUTEL);
    if (v && v.v === voertuigNu && nu - v.t >= 0 && nu - v.t < VRIJ_MS) return { zin: 'Je was nog onderweg met de gids.', knop: 'Ga verder met luisteren', nee: function () { wisSleutel(VRIJ_SLEUTEL); },
      ja: function () { vrij().then(function (goed) { if (!goed) return; (Array.isArray(v.gehad) ? v.gehad : []).forEach(function (id) { if (typeof id === 'string') RIT.gehad[id] = 'bereikt'; }); RIT.klokOud = v.klok; wachtTerug(v.wacht); ritStart(); }); } };
    w = leesJson(VEER_NU);
    if (w && voertuigNu === 'boot' && !VEER.loopt && VR.goedDoel(w.doel) && nu - w.begon >= 0 && nu - w.begon < VEER_MS) return { zin: 'Je was onderweg met de veerpont.', knop: 'Ga verder met de overtocht', nee: function () { wisSleutel(VEER_NU); },
      ja: function () { var geldt = wachtMerk(); veerLaad().then(function () { if (!geldt() || !leesJson(VEER_NU)) return; naarScherm('#veer'); VEER.doel = w.doel; veerStart(w); }, function () { meld('De verhalen zijn nu niet te laden. Probeer het zo nog eens.'); }); } };
    var o = leesJson(OV_NU);
    if (o && voertuigNu === 'ov' && nu - o.t >= 0 && nu - o.t < OV_MS) return { zin: 'Je zat nog in de bus of trein.', knop: 'Ga verder met je rit', nee: function () { wisSleutel(OV_NU); }, ja: function () { ovVerder(o); } };
    t = !TOCHT.open && voertuigNu === 'lopen' && tochtLoopt();
    if (t) return { zin: 'Jullie waren nog bezig met de speurtocht.', knop: 'Ga verder met de speurtocht', nee: function () { t.st.t = 0; bewaarJson(t.sleutel, t.st); },
      ja: function () {
        if (t.sleutel === TOCHT_SLEUTEL) { tochtOpen(false); return; }
        var geldt = wachtMerk();
        Promise.all([laad(), vragenLaad()]).then(function () {
          if (!geldt()) return;
          var e = SP.leesLink(t.link, bestaat), id = t.sleutel.slice(TOCHT_SLEUTEL.length + 1); if (!e) { wisSleutel(TOCHT_NU); verderToon(); meld('Deze speurtocht is niet meer te openen.'); return; }
          if (id !== 'link') e.id = id; eigenSpeel(e);
        }, function () { meld('De speurtocht is nu niet te laden. Probeer het zo nog eens.'); });
      } };
    return null;
  }
  function verderToon() {   // een vraag tegelijk: staat dit er, dan komen de andere knoppen na "Niet meer"
    var x = bezigMet(), bord = voertuigNu === 'trekker' || voertuigNu === 'scooter', vak = $('#verderVak'), voor = $(bord ? '#trVorige' : '#startKnoppen');
    if (vak.nextElementSibling !== voor) voor.parentNode.insertBefore(vak, voor);   // een vak, op het scherm waar je bent
    vak.hidden = !x; $('#startKnoppen').hidden = !bord && !!x;
    if (x) $('#verderZin').textContent = x.zin;
    $('[data-knop="verderJa"]').textContent = x ? x.knop : 'Ga verder met je rit';
  }
  // de speurtocht waar je het laatst in zat; ouder dan een dag vragen we niet meer (hij blijft wel staan bij Speurtocht)
  function tochtLoopt() {
    var n = leesJson(TOCHT_NU) || {}, k = typeof n.s === 'string' && n.s.indexOf(TOCHT_SLEUTEL) === 0 ? n.s : TOCHT_SLEUTEL, t = leesJson(k);
    return t && !t.stil && t.stap !== undefined && ['intro', 'eind'].indexOf(t.stap) < 0 && Date.now() - (Number(t.t) || 0) < 86400000 ? { sleutel: k, st: t, link: String(n.link || '') } : null;
  }
  function verderNee() { var x = bezigMet(); if (x) x.nee(); verderToon(); }
  function verderJa() { var x = bezigMet(); if (x) x.ja(); else verderToon(); }
  function ritVerder(x) {
    var spul = x.code ? { code: x.code, om: x.om } : Object.assign({}, x.route, { naam: x.naam });
    // 678/673: zat er een speurtocht bij de rit, dan eerst de vragen ophalen; lukt dat niet, dan gaat de rit zonder verder
    var geldt = wachtMerk();
    (x.vragen ? vragenLaad().catch(function () {}) : Promise.resolve()).then(function () {
      return geldt() && openRoute(spul, function () { $('#start').hidden = false; verderToon(); window.scrollTo(0, 0); });
    }).then(function (goed) {
      if (!goed || !RIT) return;
      if (x.vragen) { RIT.vragen = true; var sp = SP.schoonSp(x.vragen.sp); if (sp) { RIT.sp = sp; RIT.spBij = Object.assign({}, x.vragen.bij); } }
      RIT.voortgang = Math.min(x.voortgang, RIT.cum[RIT.cum.length - 1]); RIT.begon = x.begin; RIT.klokOud = x.klok; RIT.opLijn = RIT.voortgang > 30; RIT.hervat = Date.now();
      x.gehad.forEach(function (id) { RIT.gehad[id] = 'voorbij'; });
      wachtTerug(x.wacht);
      ritStart();
    }).catch(function () { meld('Deze route is nu niet te openen.'); });
  }
  // ---- 678/581: de speurtocht. WAT een vraag geeft en welke letter erbij hoort rekent speurtocht.js; de vragen (vragen.json) en de
  // groepstocht (groep.json) komen uit de bouw, die elk antwoord naast het verhaal legt. Tijdens het rijden komt er nooit een vraag.
  var SP = window.LRSpeur, VRAGEN = null, VRAAG = { k: '', eind: false, klok: null, later: {}, fout: {} }, VRAAG_LANG_MS = window.__lrVraagLangMs || 90000, VRAGEN_SLEUTEL = 'lrnieuw_vragen', TOCHT_SLEUTEL = 'lrnieuw_tocht';
  function vragenLaad() { return VRAGEN ? Promise.resolve(VRAGEN) : haal('vragen.json').then(function (q) { VRAGEN = q; return q; }); }
  function ritVragen() {   // de vragen die deze rit kan geven: een per verhaal dat er klinkt
    var uit = [];
    RIT.stops.forEach(function (s) { hoorbaarLijst(s).forEach(function (v) { var k = sleutelVan(s, v); if (VRAGEN[k] && uit.indexOf(k) < 0) uit.push(k); }); });
    return uit;
  }
  function vragenToon() {
    var b = $('[data-knop="vragen"]'), r = RIT; b.hidden = true;
    if (!r || r.trekker || r.vrij || r.ov || r.loopt) return;
    vragenLaad().then(function () {
      if (RIT !== r || r.loopt) return;
      if (r.vragen == null) r.vragen = lees(VRAGEN_SLEUTEL) === 'aan';
      b.hidden = !ritVragen().length; zetSchakel('vragen', r.vragen);
    }, function () { /* zonder de vragen is de rit gewoon een rit */ });
  }
  function vragenWissel() { if (!RIT) return; RIT.vragen = !RIT.vragen; bewaar(VRAGEN_SLEUTEL, RIT.vragen ? 'aan' : 'uit'); zetSchakel('vragen', RIT.vragen); }
  function vragenBegin() {
    $('[data-knop="vragen"]').hidden = true; $('[data-knop="andersom"]').hidden = true;
    if (!RIT.vragen || !VRAGEN || !ritVragen().length) return;
    RIT.sp = RIT.sp || SP.begin(TL.taal(), ritVragen().length, RIT.naam); RIT.spBij = RIT.spBij || {};
    VRAAG.klok = setInterval(vraagTik, 1000);
  }
  function vragenStop() { clearInterval(VRAAG.klok); VRAAG.klok = null; VRAAG.k = ''; VRAAG.eind = false; VRAAG.later = {}; VRAAG.fout = {}; $('#vraagVak').hidden = true; $('[data-knop="vraagOpen"]').hidden = true; $('[data-knop="vragen"]').hidden = true; }
  function vraagGehoord(s, k) { if (RIT.sp && RIT.vragen && VRAGEN[k]) { SP.gehoord(RIT.sp, k); RIT.spBij[k] = schermNaam(s); } }
  function vraagKan() { return !!(RIT && RIT.sp && RIT.sp.open.length) && SP.magVraag(rijdtAls(), RIT.hier && RIT.hier.snelheid); }
  function vraagTik() {
    if (RIT) hoorStand();
    if (!RIT || !RIT.sp) return;
    if (!$('#vraagVak').hidden && !VRAAG.eind && !SP.magVraag(rijdtAls(), RIT.hier && RIT.hier.snelheid)) vraagDicht();   // je rijdt weer: de vraag wacht
    if (vraagStaatOpen() && RIT.wacht && RIT.wacht.length && Date.now() - VRAAG.sinds > VRAAG_LANG_MS) vraagDicht();   // vergeten? Dan gaat het volgende verhaal voor
    $('[data-knop="vraagOpen"]').hidden = !(vraagKan() && !RIT.navAlleen && !bezigMetVerhaal() && $('#vraagVak').hidden && $('[data-knop="ritKlaar"]').hidden);
  }
  function vraagDicht() { if ($('#vraagVak').hidden) return; stil(); $('#vraagVak').hidden = true; VRAAG.k = ''; }   // zolang de vraag open stond klonk er geen verhaal: dit stopt alleen de vraag zelf
  function vraagStaatOpen() { return !!RIT && !$('#vraagVak').hidden && !VRAAG.eind; }   // een nieuw verhaal wacht dan in de rij
  function lettersToon(vak, rij) {
    vak.hidden = !rij.length; vak.setAttribute('data-eigen', ''); vak.setAttribute('role', 'img');
    vak.setAttribute('aria-label', rij.map(function (c) { return c || '?'; }).join(' '));
    vak.replaceChildren.apply(vak, rij.map(function (c) { return el('span', c || '·', { class: c ? 'letter' : 'letter leeg' }); }));
  }
  function vraagTekst(k) { var q = VRAGEN[k], t = q[TL.taal()] ? TL.taal() : 'nl'; return { q: q[t], taal: t }; }
  function vraagToon(k) {
    var x = vraagTekst(k); VRAAG.k = k; VRAAG.sinds = Date.now(); gekraakt($('#vraagTekening'), false);
    if (!$('#ritMeer').hidden) meerWissel();
    $('#vraagKop').textContent = 'Vraag bij ' + RIT.spBij[k];
    eigenTekst($('#vraagZin'), { tekst: x.q[0], taal: x.taal });
    $('#vraagKeuzes').hidden = false;
    $('#vraagKeuzes').replaceChildren.apply($('#vraagKeuzes'), SP.keuzes(x.q, k).map(function (c) { return el('button', c.tekst, { class: 'download', 'data-antwoord': c.goed ? '1' : '0', 'data-eigen': '', lang: x.taal }); }));
    $('#vraagKeuzes').querySelectorAll('button').forEach(function (b) { if ((VRAAG.fout[k] || {})[b.textContent]) { b.disabled = true; b.textContent = '✕ ' + b.textContent; } });   // wat je al probeerde blijft zichtbaar
    $('#vraagUit').textContent = '';
    lettersToon($('#vraagLetters'), SP.letters(RIT.sp));
    $('#vraagPaar').hidden = false; $('[data-knop="vraagDoor"]').hidden = true;
    $('#vraagVak').hidden = false; $('[data-knop="vraagOpen"]').hidden = true;
    zeg(x.q[0], 'verhaal');
  }
  function vraagOpen() { if (vraagKan()) vraagToon(RIT.sp.open[0]); }
  function vraagAf(hoe) {   // 'goed' of 'gezien'
    var x = vraagTekst(VRAAG.k), had = SP.af(RIT.sp), voor = SP.letters(RIT.sp).join('');
    stil(); SP.klaar(RIT.sp, VRAAG.k, hoe); if (RIT.loopt) lopendBewaar(Date.now());   // 678/673: een letter is meteen bewaard
    $('#vraagKeuzes').querySelectorAll('button').forEach(function (b) { b.disabled = true; if (b.getAttribute('data-antwoord') === '1') { b.classList.add('raak'); b.textContent = '✓ ' + x.q[1]; } });
    var nu = SP.letters(RIT.sp);
    $('#vraagUit').textContent = (hoe === 'goed' ? 'Goed zo!' : 'Dit is het antwoord.') + (nu.join('') !== voor ? ' Je krijgt een letter.' : '') + (SP.af(RIT.sp) && !had ? ' Het woord is af: ' + RIT.sp.woord + '.' : '');
    lettersToon($('#vraagLetters'), nu);
    $('#vraagPaar').hidden = true; $('[data-knop="vraagDoor"]').hidden = false; $('[data-knop="vraagDoor"]').focus();
  }
  function vraagKies(b) {
    if (b.disabled || !VRAAG.k) return;
    if (b.getAttribute('data-antwoord') === '1') { vraagAf('goed'); return; }
    (VRAAG.fout[VRAAG.k] = VRAAG.fout[VRAAG.k] || {})[b.textContent] = 1;
    b.disabled = true; b.textContent = '✕ ' + b.textContent;
    $('#vraagUit').textContent = 'Dat is het niet. Probeer een ander antwoord.';
  }
  function vraagLater() { if (!VRAAG.eind) { vraagDicht(); return; } VRAAG.later[VRAAG.k] = 1; vraagEind(false); }   // 678/629: alleen DEZE vraag, niet alles wat nog komt
  function vraagDoor() {
    if (VRAAG.eind) { if (VRAAG.k) vraagEind(false); else { vraagDicht(); ritEinde(); } return; }
    if (vraagKan()) vraagToon(RIT.sp.open[0]); else vraagDicht();
  }
  // Aan het eind van de rit: eerst de vragen die nog open staan, dan hoe het ging.
  function vraagEind(klaar) {
    if (!VRAAG.eind) stil();
    if (!VRAAG.eind) VRAAG.later = {};
    VRAAG.eind = true;
    var nog = RIT.sp.open.filter(function (k) { return !VRAAG.later[k]; });
    if (!klaar && nog.length) { vraagToon(nog[0]); return; }
    var n = SP.aantal(RIT.sp), goed = SP.aantal(RIT.sp, 'goed');
    VRAAG.k = '';
    $('#vraagKop').textContent = 'Klaar!';
    var z = $('#vraagZin'); z.removeAttribute('data-eigen'); z.removeAttribute('lang');
    z.textContent = !n ? 'Je hebt geen vragen beantwoord.' : 'Je had ' + goed + ' van de ' + n + ' vragen goed.' + (RIT.sp.open.length ? ' ' + (RIT.sp.open.length === 1 ? 'Een vraag sloeg je over.' : RIT.sp.open.length + ' vragen sloeg je over.') : '');
    $('#vraagKeuzes').hidden = true; $('#vraagPaar').hidden = true;
    if (SP.af(RIT.sp)) gekraakt($('#vraagTekening'), true);
    $('#vraagUit').textContent = !RIT.sp.woord ? '' : SP.af(RIT.sp) ? 'Het woord is ' + RIT.sp.woord + '.' : 'Het woord is nog niet af. Op deze route kun je het nog eens proberen.';
    lettersToon($('#vraagLetters'), SP.letters(RIT.sp));
    $('[data-knop="vraagDoor"]').hidden = false; $('#vraagVak').hidden = false;
  }
  function gekraakt(vak, ja) { vak.hidden = !ja; vak.innerHTML = ja ? SP.TEKENING : ''; }   // 678/635: stil, zelfgetekend
  function ritKlaar() { if (RIT && RIT.sp && RIT.vragen && (RIT.sp.open.length || SP.aantal(RIT.sp))) vraagEind(false); else ritEinde(); }
  // 678/625: aan het eind een rustig scherm: delen, bewaren of verder. Alleen bij een route die te delen is (niet bij de trekker,
  // de bus of zonder route). In de link staat de geplande route, nooit waar je echt liep en geen tijdstip.
  var KLAAR = { x: null, slug: '', terug: null };
  function ritEinde() {
    var x = RIT && ritSpul();
    if (!x || RIT.uitLaatste) { ritTerug(); return; }   // begint of eindigt hij bij je laatste plek, dan deel of bewaar je hem niet (678/621)
    KLAAR = { x: x, slug: x.code ? RIT.r.slug : '', terug: null };
    var m = RIT.gemeten ? RIT.gemeten.meter : 0;
    $('#klaarZin').textContent = m >= 200 ? 'Afgelegd: ' + kmTekst(m) + ' km.' : '';
    sterZet($('[data-knop="klaarBewaar"]'), isBewaard(x.id));
    mijlpaalToon();
    KLAAR.terug = ritSluit(); naarScherm('#klaar');
  }
  var MIJLPAAL_SLEUTEL = 'lrnieuw_mijlpaal';   // 678/635: bij 10, 25 en 50 plekken een regel, alleen hier aan het eind
  function mijlpaalToon() {
    var n = SP.mijlpaal(SP.plekkenGehoord(gehoord), lees(MIJLPAAL_SLEUTEL)), z = $('#mijlpaalZin');
    z.hidden = !n; z.textContent = n ? 'Je hoorde al ' + n + ' plekken.' : '';
    if (n) bewaar(MIJLPAAL_SLEUTEL, String(n));
  }
  function klaarDeel() { deelOpen(KLAAR.slug ? { slug: KLAAR.slug } : { route: KLAAR.x }); }
  function klaarBewaar() { sterZet($('[data-knop="klaarBewaar"]'), sterWissel(KLAAR.x)); }
  function klaarVerder() { $('#klaar').hidden = true; ritNaar(KLAAR.terug || {}); }
  function kmTekst(m) { return (Math.round(m / 100) / 10).toFixed(1).replace('.', ','); }

  // ---- het scherm Speurtocht: de groepstocht, of vragen op een wandelroute
  var BORD_SLEUTEL = 'lrnieuw_bord', EIGEN_TOCHT = 'lrnieuw_tochten', TOCHT = { g: null, nu: null, sleutel: '', begon: 0, st: null, klok: null, terug: null };
  function tochtLaad() { return TOCHT.g ? Promise.resolve(TOCHT.g) : haal('groep.json').then(function (g) { TOCHT.g = g; return g; }); }
  function naarScherm(id) { SCHERMEN.forEach(function (q) { $(q).hidden = q !== id; }); window.scrollTo(0, 0); }
  function driet(d) { return { tekst: SP.een(d, TL.taal()), taal: TL.taal() }; }
  function eigen(tag, d, attrs) { return eigenTekst(el(tag, null, attrs), driet(d)); }
  function speurOpen() {
    Promise.all([laad(), tochtLaad(), vragenLaad()]).then(function (d) {
      eigenToon();
      var st = SP.schoon(leesJson(TOCHT_SLEUTEL), d[1].stops), bezig = !!st && st.stap !== 'intro';
      eigenTekst($('#speurTitel'), driet(d[1].titel));
      $('[data-knop="tochtOpen"]').textContent = bezig ? 'Ga verder' : 'Begin de speurtocht';
      $('[data-knop="tochtNieuw"]').hidden = !bezig;
      $('#speurRoutes').replaceChildren.apply($('#speurRoutes'), d[0].routes.filter(function (r) { return r.afspelen && r.verhalen && V.routeBij(voertuigNu, r.code); }).map(function (r) { return el('button', r.naam, { class: 'download', 'data-vraagroute': r.code }); }));
      naarScherm('#speur');
    }, function () { meld('De speurtocht is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function speurTerug() { naarScherm('#start'); verderToon(); }
  function vraagRoute(code) { loop(code, speurOpen).then(function (goed) { if (goed && RIT) { RIT.vragen = true; vragenToon(); } }); }
  function tochtBewaar() { bewaarJson(TOCHT.sleutel, Object.assign({}, TOCHT.st, { t: Date.now() })); }
  function tochtOpen(nieuw) {
    tochtLaad().then(function (g) { tochtSpeel(g, TOCHT_SLEUTEL, nieuw); }, function () { meld('De speurtocht is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function tochtSpeel(g, sleutel, nieuw) {   // de groepstocht en je eigen speurtocht lopen door dezelfde schermen
    bewaarJson(TOCHT_NU, { s: sleutel, link: String(g.link || '').replace('#tocht=', '') });
    TOCHT.open = true; TOCHT.nu = g; TOCHT.sleutel = sleutel; TOCHT.st = (!nieuw && SP.schoon(leesJson(sleutel), g.stops)) || SP.verse(); TOCHT.begon = TOCHT.st.sec;
    naarScherm('#tocht'); tochtToon();
  }
  function tochtTerug() { stil(); clearInterval(TOCHT.klok); TOCHT.klok = null; speurOpen(); }
  function tochtKlokToon() { var k = $('#tochtKlok'); k.hidden = !TOCHT.st.klok; k.textContent = 'Klok: ' + SP.tijd(TOCHT.st.sec); }
  function tochtTik() {   // tochtToon zet deze klok alleen aan bij een opdracht; ligt de telefoon weg, dan staat hij ook stil
    if (document.hidden || $('#tocht').hidden) return;
    TOCHT.st.sec++; tochtKlokToon(); if (TOCHT.st.sec % 5 === 0) tochtBewaar();
  }
  function tochtMaat(g) { return g.eigen ? (g.stops.length === 1 ? '1 opdracht.' : g.stops.length + ' opdrachten.') : 'Acht opdrachten, ongeveer ' + g.km + ' km.'; }
  function knop(tekst, wat, soort) { return el('button', tekst, { class: soort || 'groot', 'data-tocht': wat }); }
  function luisterKnop() { return knop('Luister', 'luister', 'download'); }
  function stukKnop(i) { var b = knop('Luister dit stukje', 'stuk', 'fout'); b.setAttribute('data-i', String(i)); return b; }
  function tochtToon() {
    var g = TOCHT.nu, st = TOCHT.st, s = g.stops[st.stop], uit = [], q = s.vraag, h = SP.hulp(q, st.trede), vraag = st.stap === 'vraag';
    TOCHT.lees = [];
    clearInterval(TOCHT.klok); TOCHT.klok = vraag && st.klok ? setInterval(tochtTik, 1000) : null;
    var tekst = function (d, attrs) { var x = driet(d); TOCHT.lees.push(x.tekst); SP.alineas(x.tekst).forEach(function (z) { uit.push(eigenTekst(el('p', null, attrs || { class: 'tochtTekst' }), { tekst: z, taal: x.taal })); }); };
    var bron = function (b) { if (b.length) uit.push(bronP(b)); };
    var over = function () { uit.push(knop('Sla deze opdracht over', 'over', 'fout')); };
    eigenTekst($('#tochtKop'), driet(g.titel));
    $('#tochtWaar').textContent = st.stap === 'intro' ? tochtMaat(g) : st.stap === 'slot' || st.stap === 'eind' ? 'Alle opdrachten zijn klaar.' : 'Opdracht ' + (st.stop + 1) + ' van ' + g.stops.length;
    lettersToon($('#tochtLetters'), st.stap === 'intro' ? [] : SP.letterRij(g, st)); tochtKlokToon();
    if (st.stap === 'intro') {
      uit.push(el('p', g.eigen ? 'Zelf gemaakt. Lees alles hardop voor aan de groep.' : 'Dit is een oud volksverhaal. Lees het hardop voor aan de groep.', { class: 'klein' }));
      g.intro.forEach(function (d, i) { tekst(d); if (g.intro.length > 1) uit.push(stukKnop(i)); }); if (g.intro.length) uit.push(luisterKnop());
      var sch = el('button', null, { class: 'schakel', 'data-tocht': 'klok', role: 'switch', 'aria-checked': st.klok ? 'true' : 'false' }); sch.appendChild(el('span', 'Met tijdklok')); sch.appendChild(el('b', st.klok ? '✓ Aan' : '✕ Uit')); uit.push(sch);
      uit.push(el('p', 'De klok loopt alleen bij een opdracht. Lopen en rondkijken telt niet mee.', { class: 'klein' }));
      uit.push(knop('Naar opdracht 1', 'begin'));
      uit.push(knop('Code voor de anderen', 'qr', 'download'));
    } else if (st.stap === 'ga') {
      uit.push(eigen('h3', s.naam)); if (s.ga) tekst(s.ga); else uit.push(el('p', s.plek ? 'Ga naar deze plek.' : 'Deze opdracht kan overal.'));
      if (s.plek) { uit.push(knop('Hoe ver nog?', 'ver', 'download')); uit.push(el('p', '', { id: 'tochtVer', role: 'status' })); }
      uit.push(knop('We zijn er', 'er')); over();
    } else if (st.stap === 'lees') {
      uit.push(eigen('h3', s.naam)); s.tekst.forEach(function (d, i) { tekst(d); if (s.tekst.length > 1) uit.push(stukKnop(i)); }); bron(s.bron);
      if (s.tekst.length) uit.push(luisterKnop()); uit.push(knop('Naar de opdracht', 'vraag'));
    } else if (vraag) {
      uit.push(eigen('h3', s.naam)); tekst(q.v, { class: 'tochtVraag' });
      h.hints.forEach(function (d) { uit.push(eigen('p', d, { class: 'tochtHint' })); });
      if (q.soort === 'keuze') SP.keuzes([''].concat(SP.een(q.a, TL.taal())), s.id).forEach(function (c) { uit.push(el('button', c.tekst, { class: 'download', 'data-tocht': c.goed ? 'raak' : 'mis', 'data-eigen': '', lang: TL.taal() })); });
      else if (SP.zonderAntwoord(q)) uit.push(knop('Gelukt', 'raak'));
      else { uit.push(el('input', null, { id: 'tochtVeld', type: 'text', inputmode: q.soort === 'tel' ? 'numeric' : 'text', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Jullie antwoord', placeholder: 'Jullie antwoord' })); uit.push(knop('Kijk na', 'kijk')); }
      uit.push(el('p', TOCHT.zin || '', { id: 'tochtZin', role: 'status' }));
      if (!SP.zonderAntwoord(q)) uit.push(knop(h.nogHints ? 'Geef een hint' : 'Toon het antwoord', 'hulp', 'download'));
      over();
    } else if (st.stap === 'goed') {
      var hoe = st.af[s.id];
      uit.push(el('h3', hoe === 'goed' ? 'Goed zo!' : hoe === 'over' ? 'Overgeslagen.' : 'Dit is het antwoord.'));
      if (hoe !== 'over' && q.opl) uit.push(eigen('p', q.opl)); else if (hoe === 'gezien') uit.push(eigen('p', q.a.map(function (a) { return a[0]; })));
      if (s.letter) uit.push(el('p', 'De letter is van jullie:'), el('span', s.letter, { class: 'letter groteLetter', 'data-eigen': '' }));
      uit.push(knop(Object.keys(st.af).length === g.stops.length ? 'Naar het einde' : 'Verder', 'verder'));
    } else if (st.stap === 'slot') {
      tekst(g.slot.vraag, { class: 'tochtVraag' }); uit.push(eigen('p', g.slot.uitleg, { class: 'klein' }));
      uit.push(el('input', null, { id: 'tochtVeld', type: 'text', maxlength: '200', autocomplete: 'off', enterkeyhint: 'done', 'aria-label': 'Jullie antwoord', placeholder: 'Jullie antwoord' }));
      uit.push(knop('Klaar', 'slot'));
    } else {
      if (g.slot) { tekst(SP.slotTekst(g.slot, st.zei)); uit.push(el('h3', 'En nu het echte verhaal')); }
      if (g.slotzin) tekst(g.slotzin, { class: 'tochtVraag' });
      if (g.woord) { var tk = el('div', null, { class: 'tekening', id: 'tochtTekening' }); gekraakt(tk, true); uit.push(tk, el('h3', 'Gekraakt!'), el('p', 'De letters maken het woord ' + g.woord + '.')); }
      g.onthuld.forEach(function (o) { tekst(o.tekst); bron(o.bron); });
      if (g.slot) { uit.push(luisterKnop()); uit.push(eigen('p', g.foto, { class: 'tochtVraag' })); }
      var kaart = el('div', null, { id: 'tochtKaart' }), nu = new Date();
      kaart.appendChild(el('b', st.naam || g.woord || '★', { id: 'tochtNaamToon', 'data-eigen': '' }));
      kaart.appendChild(eigen('span', g.titel)); kaart.appendChild(el('span', K.maandTekst(nu.getFullYear() + '-' + ('0' + (nu.getMonth() + 1)).slice(-2))));
      kaart.appendChild(el('span', tochtMaat(g))); if (st.klok) kaart.appendChild(el('span', 'Klok: ' + SP.tijd(st.sec)));
      // 678/625: een teken per opdracht en hoe laat jullie klaar waren (los eronder). Alleen op dit scherm: in een bericht of de oorkonde staat het niet.
      var stip = el('div', null, { class: 'stippen' }); SP.stippen(g.stops, st).forEach(function (q, i) { stip.appendChild(el('span', (i + 1) + ' ' + q.teken, { 'aria-label': 'Opdracht ' + (i + 1) + ': ' + q.woord, role: 'img' })); }); kaart.appendChild(stip);
      uit.push(kaart);
      // los van de kaart: zo staat er geen tijd op iets dat je kunt laten zien of delen
      if (st.klaar) uit.push(el('p', 'Klaar om ' + S.klok(st.klaar), { id: 'tochtKlaarTijd', class: 'klein' }));
      uit.push(el('p', '\u25CF zelf opgelost, \u25D0 antwoord bekeken, \u25CB overgeslagen', { class: 'klein' }));
      var veld = el('input', null, { id: 'tochtNaam', type: 'text', maxlength: '40', autocomplete: 'off', 'aria-label': 'Naam van jullie groep', placeholder: 'Naam van jullie groep' }); veld.value = st.naam; uit.push(veld);
      if (st.klok) bordToon(uit, g, st);
      var pr = el('div', null, { class: 'paar' }); pr.appendChild(knop('Oorkonde', 'oorkonde', 'download')); pr.appendChild(knop('Deel dit', 'deel', 'download')); uit.push(pr);
      uit.push(el('p', '', { id: 'tochtZin', role: 'status' })); uit.push(knop('Nog een keer', 'opnieuw', 'fout'));
    }
    TOCHT.zin = '';
    $('#tochtInhoud').replaceChildren.apply($('#tochtInhoud'), uit);
  }
  function tochtNaar(stap) { stil(); TOCHT.st.stap = stap; if (stap === 'eind' && !TOCHT.st.klaar) TOCHT.st.klaar = Date.now(); TOCHT.zin = ''; tochtBewaar(); tochtToon(); window.scrollTo(0, 0); }
  function tochtAf(hoe) { var st = TOCHT.st, s = TOCHT.nu.stops[st.stop]; st.af[s.id] = hoe; st.per[s.id] = [Math.max(0, st.sec - TOCHT.begon), st.trede]; tochtNaar('goed'); }
  function tochtVer() {
    var p = $('#tochtVer'), s = TOCHT.nu.stops[TOCHT.st.stop];
    if (!navigator.geolocation) { p.textContent = 'Deze telefoon kan zijn plek niet doorgeven.'; return; }
    uitlegWeg(); p.textContent = 'Even kijken waar je bent...';
    navigator.geolocation.getCurrentPosition(function (pos) {
      var hier = { lat: pos.coords.latitude, lon: pos.coords.longitude }, m = K.afstandM(hier, s.plek);
      p.textContent = m <= Math.max(30, Math.min(80, pos.coords.accuracy || 0)) ? 'Jullie zijn er.' : 'Nog ' + K.afstandTekst(m).replace('op ', '') + ', naar het ' + SP.kant(hier, s.plek) + '.';
    }, function (fout) { p.textContent = 'Zonder je plek kan ik dat niet zeggen. Lees de aanwijzing.'; plekMis(fout, p); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  }
  function tochtKlik(wat, b) {
    var st = TOCHT.st, s = TOCHT.nu.stops[st.stop], q = s.vraag;
    if (wat === 'luister') { stil(); var t = TOCHT.lees.join(' '); TEKSTTAAL[t] = TL.taal(); speel('tocht-' + st.stap + '-' + s.id, t); return; }
    if (wat === 'stuk') { var i = Number(b.getAttribute('data-i')), w = TOCHT.lees[i]; if (w) { stil(); TEKSTTAAL[w] = TL.taal(); speel('tocht-' + st.stap + '-' + s.id + '-' + i, w); } return; }
    if (wat === 'qr') { var g = TOCHT.nu; deelLink(driet(g.titel).tekst, basisAdres() + (g.link || '#speurtocht'), '#tocht', 'Wie de code scant, opent de speurtocht op de eigen telefoon.' + (g.eigen ? ' De antwoorden zitten erin.' : ''), 'Deze link is te lang voor een QR-code. Stuur de link.'); return; }
    if (wat === 'klok') { st.klok = !st.klok; tochtBewaar(); tochtToon(); return; }
    if (wat === 'begin') { tochtNaar('ga'); return; }
    if (wat === 'ver') { tochtVer(); return; }
    if (wat === 'er') { tochtNaar('lees'); return; }
    if (wat === 'vraag') { st.trede = 0; TOCHT.begon = st.sec; tochtNaar('vraag'); return; }
    if (wat === 'over') { tochtAf('over'); return; }
    if (wat === 'raak') { tochtAf('goed'); return; }
    if (wat === 'mis') { b.disabled = true; b.textContent = '✕ ' + b.textContent; $('#tochtZin').textContent = 'Dat is het niet. Probeer een ander antwoord.'; return; }
    if (wat === 'kijk') {
      var a = $('#tochtVeld').value;
      if (SP.klopt(q, a)) { tochtAf('goed'); return; }
      if (!SP.plat(a)) { $('#tochtZin').textContent = 'Typ eerst een antwoord.'; return; }
      st.trede = Math.min(q.hints.length, st.trede + 1); TOCHT.zin = 'Dat is het niet. Probeer het nog eens.'; tochtBewaar(); tochtToon(); $('#tochtVeld').value = a; return;
    }
    if (wat === 'hulp') { st.trede++; if (SP.hulp(q, st.trede).antwoord) { tochtAf('gezien'); return; } tochtBewaar(); tochtToon(); return; }
    if (wat === 'verder') { stil(); SP.volgende(st, TOCHT.nu.stops); tochtNaar(st.stap === 'slot' && !TOCHT.nu.slot ? 'eind' : st.stap); return; }
    if (wat === 'slot') { st.zei = SP.schoonTekst($('#tochtVeld').value, 200); tochtNaar('eind'); return; }
    if (wat === 'opnieuw') { tochtSpeel(TOCHT.nu, TOCHT.sleutel, true); return; }
    if (wat === 'oorkonde') { oorkonde(); return; }
    if (wat === 'bord') { bordErbij(); return; }
    if (wat === 'bordWis') { bewaarJson(BORD_SLEUTEL, []); tochtToon(); return; }
    if (wat === 'deel') tochtDeel();
  }
  function tochtDeel() {   // alleen de naam, het woord en de maand: geen plek en geen tijdstip
    var st = TOCHT.st, zelf = TOCHT.nu.stops.filter(function (q) { return st.af[q.id] === 'goed'; }).length;
    var score = st.klok ? 'Punten: ' + SP.punten(st) + '.' : zelf + ' van ' + TOCHT.nu.stops.length + ' zelf opgelost.';
    var tekst = (st.naam ? st.naam + ': ' : '') + driet(TOCHT.nu.titel).tekst + (TOCHT.nu.eigen ? '. ' : ' (Stavoren). ') + (TOCHT.nu.woord ? TOCHT.nu.woord + '. ' : '') + TL.zin(score), link = basisAdres() + (TOCHT.nu.link || '#speurtocht');
    var zin = function (z) { $('#tochtZin').textContent = z; };
    if (navigator.share) { navigator.share({ title: 'Luisterroute', text: tekst, url: link }).then(function () {}, function (e) { if (e && e.name !== 'AbortError') zin('Sturen lukte niet. Kopieer de link.'); }); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tekst + ' ' + link).then(function () { zin('De tekst met de link is gekopieerd.'); }, function () { zin('Kopieren lukte niet in deze browser.'); }); else zin('Kopieren lukte niet in deze browser.');
  }
  document.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'tochtNaam') { TOCHT.st.naam = SP.schoonTekst(e.target.value, 40); $('#tochtNaamToon').textContent = TOCHT.st.naam || TOCHT.nu.woord || '★'; tochtBewaar(); }
  });
  // ---- 678/582: punten en een scorebord (alleen met de klok aan), en de oorkonde
  function bordToon(uit, g, st) {
    var p = SP.punten(st), l = SP.schoonBord(leesJson(BORD_SLEUTEL)), heeft = l.length;
    // staat er een andere groep op, dan staan jullie er vanzelf bij: je eigen code hoeft er niet in
    if (heeft) l = l.filter(function (x) { return x.naam !== st.naam; }).concat({ naam: st.naam, punten: p, wij: true }).sort(function (a, b) { return b.punten - a.punten; });
    uit.push(el('h3', 'Punten: ' + p));
    uit.push(el('p', 'Anderhalve minuut per opdracht geeft de meeste punten. Haasten helpt niet.', { class: 'klein' }));
    uit.push(el('p', 'Jullie code: ' + SP.code(p, g.stops.length), { id: 'tochtCode' }));
    uit.push(el('h3', 'Scorebord')); uit.push(el('p', 'Speelt er nog een groep? Typ hun naam en hun code.', { class: 'klein' }));
    var ol = el('ol', null, { id: 'bord' }); l.forEach(function (x) { var li = el('li'); li.appendChild(x.naam ? el('span', x.naam, { 'data-eigen': '' }) : el('span', 'Jullie')); li.appendChild(el('b', String(x.punten))); ol.appendChild(li); }); if (l.length) uit.push(ol);
    uit.push(el('input', null, { id: 'bordNaam', type: 'text', maxlength: '40', autocomplete: 'off', 'aria-label': 'Naam van de groep', placeholder: 'Naam van de groep' }));
    uit.push(el('input', null, { id: 'bordCode', type: 'text', maxlength: '8', autocomplete: 'off', autocapitalize: 'characters', 'aria-label': 'Code van vijf tekens', placeholder: 'Code van vijf tekens' }));
    uit.push(knop('Zet op het bord', 'bord', 'download')); uit.push(el('p', TOCHT.bordZin || '', { id: 'bordZin', role: 'status' })); TOCHT.bordZin = '';
    if (heeft) uit.push(knop('Maak het bord leeg', 'bordWis', 'fout'));
  }
  function bordErbij() {
    var naam = SP.schoonTekst($('#bordNaam').value, 40), p = SP.uitCode($('#bordCode').value, TOCHT.nu.stops.length);
    var eigenCode = SP.code(SP.punten(TOCHT.st), TOCHT.nu.stops.length), zelf = $('#bordCode').value.toUpperCase().replace(/[^A-Z0-9]/g, '') === eigenCode.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!naam || p == null || zelf) { $('#bordZin').textContent = !naam ? 'Typ eerst een naam.' : p == null ? 'Deze code klopt niet. Kijk hem nog eens na.' : 'Dit is jullie eigen code. Typ de code van de andere groep.'; return; }
    var l = SP.schoonBord(leesJson(BORD_SLEUTEL)).filter(function (x) { return x.naam !== naam; }); l.push({ naam: naam, punten: p });
    bewaarJson(BORD_SLEUTEL, SP.schoonBord(l)); TOCHT.bordZin = 'Staat erop.'; tochtToon(); $('#bordZin').scrollIntoView({ block: 'center' });
  }
  function oorkonde() {   // een plaatje, gemaakt op het toestel: de naam, het woord en de maand; geen plek en geen tijdstip
    var g = TOCHT.nu, st = TOCHT.st, c = document.createElement('canvas'), x = c.getContext('2d'), nu = new Date();
    c.width = 1200; c.height = 850;
    x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, 1200, 850); x.strokeStyle = '#0B3D5C'; x.lineWidth = 14; x.strokeRect(30, 30, 1140, 790); x.lineWidth = 3; x.strokeRect(54, 54, 1092, 742);
    x.fillStyle = '#0B3D5C'; x.textAlign = 'center';
    var regel = function (t, y, maat, vet) { do { x.font = (vet ? '700 ' : '400 ') + maat + 'px system-ui, sans-serif'; maat -= 2; } while (maat > 18 && x.measureText(t).width > 1040); x.fillText(t, 600, y); };
    regel(TL.zin('Oorkonde'), 170, 84, true); regel(st.naam || TL.zin('Onze groep'), 320, 76, true);
    regel(TL.zin('heeft deze speurtocht uitgelopen:'), 410, 36); regel(driet(g.titel).tekst, 490, 50, true); if (g.woord) regel(g.woord.split('').join(' '), 610, 64, true);
    regel(TL.zin(K.maandTekst(nu.getFullYear() + '-' + ('0' + (nu.getMonth() + 1)).slice(-2))), 700, 34); regel('Luisterroute', 760, 28);
    c.toBlob(function (b) {
      var f = null; try { f = new File([b], 'oorkonde.png', { type: 'image/png' }); } catch (e) { /* dan opslaan */ }
      if (f && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: 'Luisterroute' }).then(function () {}, function (e) { if (e && e.name !== 'AbortError') bewaarBestand(b, 'oorkonde.png'); }); return; }
      bewaarBestand(b, 'oorkonde.png');
    }, 'image/png');
  }
  function bewaarBestand(b, naam) { var a = el('a', null, { download: naam }), url = URL.createObjectURL(b); a.href = url; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 10000); $('#tochtZin').textContent = 'Het plaatje staat bij je downloads.'; }

  // ---- 678/582: zelf een speurtocht maken, spelen, delen en weghalen. Alles staat op het toestel; een link draagt de hele speurtocht
  // achter het hekje. Er gaat niets naar een server.
  var MAAK = { e: null, i: -1, o: null, zin: '', wis: '' };
  function verhaalPlek(k) { var d = data.stops, n = k.split('#'), s = d.filter(function (q) { return q.id === n[0]; })[0], v = s && s.verhalen.filter(function (q) { return String(q.nr) === n[1] && !q.stop; })[0]; return v && VRAGEN && VRAGEN[k] ? { naam: naamVan(s), lat: speldVan(s).lat, lon: speldVan(s).lon, tekst: [v.tekst, v.talen ? v.talen.de : v.tekst, v.talen ? v.talen.en : v.tekst], bron: v.bron, vraag: VRAGEN[k] } : null; }
  function bestaat(k) { return !!verhaalPlek(k); }
  function mijnTochten() { return (Array.isArray(leesJson(EIGEN_TOCHT)) ? leesJson(EIGEN_TOCHT) : []).map(function (x) { return SP.schoonEigen(x, bestaat); }).filter(function (x) { return x && x.id; }).slice(0, SP.MAX.tochten); }
  function bewaarTocht(e) { var l = mijnTochten().filter(function (x) { return x.id !== e.id; }); l.unshift(e); bewaarJson(EIGEN_TOCHT, l.slice(0, SP.MAX.tochten)); }
  function eigenToon() {
    $('#speurEigen').replaceChildren.apply($('#speurEigen'), mijnTochten().map(function (e) {
      var v = el('div', null, { class: 'spul' }), t = el('div'), p = el('div', null, { class: 'paar' }); t.appendChild(el('b', e.titel, { 'data-eigen': '' })); t.appendChild(el('span', ' ' + tochtMaat({ eigen: true, stops: e.stops })));
      var k = function (woord, wat, soort) { var b = el('button', woord, { class: soort || 'download', 'data-eigentocht': wat, 'data-id': e.id }); p.appendChild(b); return b; };
      k('Speel', 'speel').disabled = !e.stops.length; k('Aanpassen', 'pas'); k('Deel', 'deel').disabled = !e.stops.length; k(MAAK.wis === e.id ? 'Ja, haal weg' : 'Haal weg', 'weg', 'fout' + (MAAK.wis === e.id ? ' zeker' : ''));
      v.append(el('span', '★', { 'aria-hidden': 'true' }), t, p); return v;
    }));
    $('[data-knop="maakNieuw"]').disabled = mijnTochten().length >= SP.MAX.tochten;
  }
  function eigenSpeel(e, nieuw) { var g = SP.naarTocht(e, TL.taal(), verhaalPlek); g.link = '#tocht=' + SP.pakLink(e); tochtSpeel(g, TOCHT_SLEUTEL + '_' + (e.id || 'link'), nieuw); }
  function eigenKlik(wat, id) {
    var e = mijnTochten().filter(function (x) { return x.id === id; })[0]; if (!e) return;
    if (wat !== 'weg') MAAK.wis = '';
    if (wat === 'speel') eigenSpeel(e); else if (wat === 'pas') maakOpen(e); else if (wat === 'deel') eigenDeel(e, '#speur');
    else if (MAAK.wis !== id) { MAAK.wis = id; eigenToon(); }
    else { MAAK.wis = ''; bewaarJson(EIGEN_TOCHT, mijnTochten().filter(function (x) { return x.id !== id; })); try { localStorage.removeItem(TOCHT_SLEUTEL + '_' + id); } catch (f) { /* niets te wissen */ } eigenToon(); }
  }
  function eigenDeel(e, terug) {
    var l = basisAdres() + '#tocht=' + SP.pakLink(e);
    deelLink(e.titel, l, terug, 'De hele speurtocht zit in de link, ook de antwoorden.' + (l.length > SP.MAX.lang ? ' De link is lang. Lukt het sturen niet, maak de verhalen dan korter.' : ''), 'Deze speurtocht is te lang voor een QR-code. Stuur de link.');
  }
  function deelLink(naam, link, terug, uitleg, teLang) {   // iets anders delen dan een route: een speurtocht of een plek
    DEEL.wat = { anders: 1 }; DEEL.r = null; DEEL.naam = naam; DEEL.link = link; DEEL.terug = terug; $('#deelZin').textContent = ''; $('#deelNaam').textContent = naam; $('#deelKop').textContent = 'Deel dit';
    var past = link.length <= S.MAX.qr && window.qrcode; DEEL.qr = past ? link : ''; $('#deelQr').hidden = !past;
    if (past) { var q = window.qrcode(0, link.length > 500 ? 'L' : 'M'); q.addData(link); q.make(); $('#deelQr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); }
    $('#deelUitleg').textContent = (past ? 'Laat de ander deze code scannen met de camera.' : teLang) + ' ' + uitleg;
    $('[data-knop="deelStuur"]').hidden = !navigator.share; $('[data-knop="deelGpx"]').hidden = true; naarScherm('#deel');
  }
  function maakOpen(e) {
    MAAK.e = e ? JSON.parse(JSON.stringify(e)) : { id: 't-' + Date.now().toString(36), titel: '', woord: '', stops: [] }; MAAK.i = -1; MAAK.o = null; MAAK.zin = '';
    naarScherm('#maker'); maakToon(); monumentenLaad();
  }
  function maakVeld(id, label, waarde, max, lang) { var l = el('label', label, { for: id }), i = el(lang ? 'textarea' : 'input', null, { id: id, maxlength: String(max), autocomplete: 'off' }); if (lang) i.rows = 4; else i.type = 'text'; i.value = waarde; var d = el('div', null, { class: 'veld' }); d.append(l, i); return d; }
  function maakKnop(tekst, wat, soort, i) { var a = { class: soort || 'download', 'data-maak': wat }; if (i != null) a['data-i'] = String(i); return el('button', tekst, a); }
  function maakLees() {   // wat er in de velden staat, voor we het scherm opnieuw tekenen
    var w = function (id) { var x = document.getElementById(id); return x ? x.value : null; };
    if (MAAK.o) { MAAK.o.n = w('mkNaam'); MAAK.o.t = w('mkTekst'); MAAK.o.v = w('mkVraag'); if (w('mkAntwoord') != null) { MAAK.o.a = w('mkAntwoord'); MAAK.o.h = w('mkHint'); } return; }
    if (w('mkTitel') != null) { MAAK.e.titel = w('mkTitel'); MAAK.e.woord = w('mkWoord'); MAAK.e.slotzin = w('mkSlot'); MAAK.waar = w('mkWaar'); }
  }
  function maakToon() {
    var e = MAAK.e, uit = [], o = MAAK.o;
    if (o) {
      uit.push(maakVeld('mkNaam', 'Naam van de plek', o.n, 60)); uit.push(maakKnop(o.p ? 'Plek weghalen' : 'Neem de plek waar ik nu ben', 'plek')); uit.push(el('p', o.p ? 'De plek staat erbij.' : 'Zonder plek kan de opdracht overal.', { class: 'klein', id: 'mkPlekZin' }));
      uit.push(maakVeld('mkTekst', 'Verhaal (mag leeg blijven)', o.t, 600, true)); uit.push(el('h3', 'Wat moeten ze doen?'));
      var r = el('div', null, { class: 'keuzes drie', role: 'group', 'aria-label': 'Wat moeten ze doen?' }); [['vraag', 'Een vraag'], ['doe', 'Iets doen'], ['foto', 'Een foto']].forEach(function (x) { r.appendChild(el('button', x[1], { 'data-maak': 'soort', 'data-soort': x[0], 'aria-pressed': o.s === x[0] ? 'true' : 'false' })); }); uit.push(r);
      uit.push(maakVeld('mkVraag', o.s === 'vraag' ? 'De vraag' : 'De opdracht', o.v, 240, true));
      if (o.s === 'vraag') { uit.push(maakVeld('mkAntwoord', 'Het antwoord (meer antwoorden: zet er een komma tussen)', o.a, 120)); uit.push(maakVeld('mkHint', 'Een hint (mag leeg blijven)', o.h, 160)); }
      uit.push(el('p', MAAK.zin, { id: 'mkZin', role: 'status' })); uit.push(maakKnop('Klaar met deze opdracht', 'oKlaar', 'groot')); uit.push(maakKnop('Niet bewaren', 'oWeg', 'fout'));
    } else {
      uit.push(maakVeld('mkTitel', 'Naam van de speurtocht', e.titel, 60));
      uit.push(el('h3', 'Opdrachten'));
      if (!e.stops.length) uit.push(el('p', 'Nog geen opdrachten.'));
      if (e.stops.length) uit.push.apply(uit, maakSchatting(e));   // 678/635
      e.stops.forEach(function (q, i) {
        var v = el('div', null, { class: 'spul' }), t = el('div'), p = el('div', null, { class: 'paar' }); t.appendChild(el('b', q.k ? verhaalPlek(q.k).naam : q.n, { 'data-eigen': '' })); t.appendChild(el('span', q.k ? 'Uit de gids, met een vraag' : 'Zelf gemaakt'));
        if (q.k && monumentStop(q.k)) t.appendChild(el('span', '\u2302 Rijksmonument', { class: 'monument' }));
        if (i) p.appendChild(maakKnop('Eerder', 'eerder', 'download', i)); if (!q.k) p.appendChild(maakKnop('Aanpassen', 'pas', 'download', i)); p.appendChild(maakKnop('Haal weg', 'weg', 'fout', i)); v.append(el('span', String(i + 1) + '.'), t, p); uit.push(v);
      });
      var vol = e.stops.length >= SP.MAX.stops;
      uit.push(maakKnop('Eigen opdracht erbij', 'nieuw')); uit[uit.length - 1].disabled = vol;
      uit.push(el('h3', 'Laat de gids plekken zoeken')); var sel = el('select', null, { id: 'mkWaar', class: 'plaats', 'aria-label': 'Waar' }); data.plaatsen.slice().sort(function (a, b) { return a.naam.localeCompare(b.naam, 'nl'); }).forEach(function (p) { sel.appendChild(el('option', p.naam, { value: p.slug })); }); sel.value = MAAK.waar || 'stavoren'; uit.push(sel);
      uit.push(el('h4', 'Hoe lang wil je spelen?'));
      var tg = el('div', null, { class: 'keuzes', role: 'group', 'aria-label': 'Hoe lang wil je spelen?' }); SP.TIJDEN.forEach(function (m) { var b = el('button', tijdWoord(m), { 'data-maak': 'tijd', 'data-n': String(m) }); b.disabled = vol; tg.appendChild(b); }); uit.push(tg);
      uit.push(el('h4', 'Of kies het aantal plekken'));
      var n = el('div', null, { class: 'keuzes drie', role: 'group', 'aria-label': 'Hoeveel plekken?' }); [3, 5, 8].forEach(function (x) { var b = el('button', x + ' plekken', { 'data-maak': 'zoek', 'data-n': String(x) }); b.disabled = vol; n.appendChild(b); }); uit.push(n);
      uit.push(el('p', MAAK.zin, { id: 'mkZin', role: 'status' }));
      uit.push(maakVeld('mkWoord', 'Het geheime woord (mag leeg blijven)', e.woord, 12)); uit.push(el('p', 'Een letter per opdracht: ' + e.stops.length + '. Past je woord niet, dan kiest de gids er een.', { class: 'klein' }));
      uit.push(maakVeld('mkSlot', 'Laatste zin voor aan het eind (mag leeg blijven)', e.slotzin || '', 200, true));
      uit.push(maakKnop('Bewaar', 'klaar', 'groot'));
    }
    MAAK.zin = ''; $('#makerKop').textContent = o ? 'Opdracht' : 'Maak een speurtocht';
    $('#makerInhoud').replaceChildren.apply($('#makerInhoud'), uit);
  }
  function maakKlik(b) {
    var wat = b.getAttribute('data-maak'), i = Number(b.getAttribute('data-i')), e = MAAK.e, o = MAAK.o;
    maakLees();
    if (wat === 'nieuw') { MAAK.i = -1; MAAK.o = { n: '', p: null, t: '', s: 'vraag', v: '', a: '', h: '' }; }
    else if (wat === 'pas') { MAAK.i = i; MAAK.o = JSON.parse(JSON.stringify(e.stops[i])); }
    else if (wat === 'weg') e.stops.splice(i, 1);
    else if (wat === 'eerder') e.stops.splice(i - 1, 0, e.stops.splice(i, 1)[0]);
    else if (wat === 'soort') o.s = b.getAttribute('data-soort');
    else if (wat === 'plek') { if (o.p) o.p = null; else { maakPlek(o); return; } }
    else if (wat === 'oWeg') MAAK.o = null;
    else if (wat === 'oKlaar') {
      var goed = SP.schoonOpdracht(o, bestaat); if (!goed) { MAAK.zin = !SP.schoonTekst(o.n, 60) ? 'Geef de plek een naam.' : !SP.schoonTekst(o.v, 240) ? 'Schrijf op wat ze moeten doen.' : 'Schrijf het antwoord erbij.'; $('#mkZin').textContent = MAAK.zin; MAAK.zin = ''; return; }
      if (MAAK.i >= 0) e.stops[MAAK.i] = goed; else e.stops.push(goed); MAAK.o = null;
    } else if (wat === 'zoek') maakZoek(Number(b.getAttribute('data-n')));
    else if (wat === 'tijd') maakZoek(0, Number(b.getAttribute('data-n')));
    else if (wat === 'klaar') { if (!e.stops.length) { $('#mkZin').textContent = 'Zet er eerst een opdracht in.'; $('#mkZin').scrollIntoView({ block: 'center' }); return; } bewaarTocht(SP.schoonEigen(e, bestaat)); speurOpen(); return; }
    maakToon(); if (['nieuw', 'pas', 'oKlaar', 'oWeg'].indexOf(wat) >= 0) window.scrollTo(0, 0); else if (wat === 'zoek' || wat === 'tijd') $('#mkZin').scrollIntoView({ block: 'center' });
  }
  // 678/635: een speurtocht op tijd, hoe ver en hoe lang hij ongeveer is, en het teken bij een rijksmonument
  var MONUMENTEN = [];
  function tijdWoord(m) { return m < 60 ? m + ' minuten' : (m % 60 ? Math.floor(m / 60) + ' uur en ' + m % 60 + ' minuten' : m / 60 + ' uur'); }
  function plekVan(q) { if (q.k) { var p = verhaalPlek(q.k); return p && { lat: p.lat, lon: p.lon }; } return q.p ? { lat: q.p[0], lon: q.p[1] } : null; }
  function monumentStop(k) { var s = data.stops.filter(function (x) { return x.id === k.split('#')[0]; })[0]; return !!s && SP.isMonument(s, MONUMENTEN); }
  function monumentenLaad() { if (MONUMENTEN.length) return; laagData().then(function (l) { MONUMENTEN = l.monumenten; if (!$('#maker').hidden && !MAAK.o) { maakLees(); maakToon(); } }, function () { /* dan zonder teken */ }); }
  function maakSchatting(e) {
    var s = SP.schatting(e.stops.map(plekVan)), km = s.meter >= 100 ? 'Ongeveer ' + kmTekst(s.meter) + ' km en ' + tijdWoord(SP.rondMin(s.minuten)) + '.' : 'Ongeveer ' + tijdWoord(SP.rondMin(s.minuten)) + '.';
    return [el('p', km, { id: 'mkSchat' }), el('p', 'Dit is een schatting: gemeten in rechte lijn van plek tot plek, met iets erbij voor de bochten, en 7 minuten per opdracht.', { class: 'klein' })];
  }
  function maakZoek(n, tijd) {
    var e = MAAK.e, waar = data.plaatsen.filter(function (p) { return p.slug === (MAAK.waar || 'stavoren'); })[0], al = e.stops.map(function (q) { return q.k; }), lijst = [];
    data.stops.forEach(function (s) { s.verhalen.forEach(function (v) { var k = s.id + '#' + v.nr; if (!v.stop && VRAGEN[k] && al.indexOf(k) < 0) lijst.push({ k: k, lat: s.lat, lon: s.lon, naam: naamVan(s) }); }); });
    var al = e.stops.map(plekVan), ruimte = Math.min(tijd ? SP.MAX.stops : n, SP.MAX.stops - e.stops.length), uit = tijd ? SP.plekkenVoorTijd(tijd, al, lijst, waar, ruimte, 4000) : SP.zoekPlekken(lijst, waar, ruimte, 4000);
    uit.forEach(function (p) { e.stops.push({ k: p.k }); });
    if (tijd) {   // eerlijk als de tijd niet te vullen is
      var min = SP.schatting(e.stops.map(plekVan)).minuten;
      MAAK.zin = !uit.length ? 'Hier zijn geen plekken met een vraag. Kies een andere plaats.' : min < tijd * 0.8 ? 'Meer dan dit past hier niet: ongeveer ' + tijdWoord(SP.rondMin(min)) + '.' : min > tijd * 1.2 ? 'Korter lukt hier niet: ongeveer ' + tijdWoord(SP.rondMin(min)) + '.' : 'De plekken staan erbij.';
      return;
    }
    MAAK.zin = uit.length === ruimte ? 'De plekken staan erbij.' : uit.length ? 'Meer plekken met een vraag zijn hier niet: ' + uit.length + ' erbij.' : 'Hier zijn geen plekken met een vraag. Kies een andere plaats.';
  }
  function maakPlek(o) {
    var mis = function (fout) { $('#mkPlekZin').textContent = HIER_MIS_KORT; if (fout) plekMis(fout, $('#mkPlekZin')); };
    if (!navigator.geolocation) { mis(); return; }
    uitlegWeg(); $('#mkPlekZin').textContent = 'Even kijken waar je bent...';
    navigator.geolocation.getCurrentPosition(function (pos) { if (MAAK.o !== o) return; maakLees(); o.p = [pos.coords.latitude, pos.coords.longitude]; maakToon(); }, mis, { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 });
  }
  var HIER_MIS_KORT = 'Ik krijg je plek niet. De opdracht kan ook zonder plek.';
  function makerTerug() { if (MAAK.o) { MAAK.o = null; maakToon(); window.scrollTo(0, 0); } else speurOpen(); }
  // Binnen met een gedeelde speurtocht: eerst kijken, dan zelf kiezen: spelen of bewaren.
  function tochtLink(t) {
    Promise.all([laad(), vragenLaad()]).then(function () {
      if (voertuigNu !== 'lopen') toonVoertuig('lopen');
      var e = SP.leesLink(t, bestaat); if (!e) { naarScherm('#start'); meld('Deze link klopt niet meer. Vraag de ander om hem opnieuw te sturen.'); return; }
      MAAK.link = e; $('#krijgNaam').textContent = e.titel; $('#krijgMaat').textContent = tochtMaat({ eigen: true, stops: e.stops }); naarScherm('#krijg');
    }, function () { meld('De speurtocht is nu niet te laden. Probeer het zo nog eens.'); });
  }
  function krijgBewaar() { var e = MAAK.link; if (!e) return; e.id = 't-' + Date.now().toString(36); bewaarTocht(e); speurOpen(); }

  function speurTik(t) {   // -> true als de tik hier hoorde
    var et = t.closest('[data-eigentocht]'), mk = t.closest('[data-maak]');
    if (et) { if (!et.disabled) eigenKlik(et.getAttribute('data-eigentocht'), et.getAttribute('data-id')); return true; }
    if (mk) { if (!mk.disabled) maakKlik(mk); return true; }
    if (MAAK.wis && !$('#speur').hidden) { MAAK.wis = ''; eigenToon(); }
    var a = t.closest('[data-antwoord]'), k = t.closest('[data-tocht]'), r = t.closest('[data-vraagroute]');
    var hv = t.closest('[data-hoorvraag]'); if (hv) { hoorVraag(hv.getAttribute('data-hoorvraag')); return true; }   // 678/635
    if (a) { vraagKies(a); return true; }
    if (k) { if (!k.disabled && TOCHT.st) tochtKlik(k.getAttribute('data-tocht'), k); return true; }
    if (r) { vraagRoute(r.getAttribute('data-vraagroute')); return true; }
    return false;
  }

  function foutVraag() { $('#foutKeuze').hidden = !$('#foutKeuze').hidden; if (RIT) RIT.foutSinds = 0; if (!$('#foutKeuze').hidden && $('#foutKeuze').scrollIntoView) $('#foutKeuze').scrollIntoView({ block: 'center' }); }
  function foutMeld(keuze) {
    if (!RIT || !RIT.verhaalVan) return;
    RIT.gemeldK = sleutelVan(RIT.stop, RIT.verhaalVan); gemeld[RIT.gemeldK] = keuze; bewaarGemeld();
    stil();
    RIT.verhaal = ''; RIT.verhaalVan = null;
    var meer = (RIT.wacht || []).some(function (w) { return w.s === RIT.stop; });
    RIT.rust = 0;
    stopZin(meer ? 'Dit verhaal klinkt hier niet meer. Er komt nog een verhaal over deze plek.' : 'Van deze plek hoor je nu alleen de naam.');
    $('#ritStopBron').textContent = '';
    ['ritLuister', 'fout', 'ander'].forEach(function (k) { $('[data-knop="' + k + '"]').hidden = true; });
    $('#foutKeuze').hidden = true; $('#foutKlaar').hidden = false; foutZinToon();
    if (RIT.maat) maatLijst();
  }
  function foutTerug() {
    if (!RIT || !RIT.stop) return;
    RIT.stop.verhalen.forEach(function (v) { nietGemeld(sleutelVan(RIT.stop, v)); });
    var st = RIT.stop;
    if (RIT.keus && !(RIT.keus[st.id] || []).length) delete RIT.keus[st.id];   // alles was gemeld toen je hier aankwam: kies opnieuw
    RIT.wacht = (RIT.wacht || []).filter(function (w) { return w.s !== st; });
    bewaarGemeld(); toonStop(st.id); zetInRij(st, 1);
    if (RIT.maat) maatLijst();
  }

  // ---- Route op maat (Stavoren). De kiezer (LRMaat) geeft alleen nummers van plekken terug; de planner maakt de weg, hier op
  // het toestel. Namen en verhalen komen uit de lijst.
  var M = window.LRMaat, maatGegevens = null, wijzers = {};
  var Z = window.LRKiezen;   // 678/633: zoeken en kiezen
  var keuze = { minuten: 60, vervoer: 'wandelen', themas: [], start: 'haven', plek: null, vorm: 'rondje', van: 'stavoren', naar: '', terug: false, vanPlek: null, naarPlek: null, via: [], rondVia: [], km: 0, loopPlek: null, verhard: false };
  var KM_KEUS = { wandelen: [3, 5, 8, 12], fietsen: [10, 20, 30, 45], auto: [25, 50, 75, 100] };   // 678/627: een rondje op lengte in plaats van op tijd
  var ZELFDE_NAAM_M = 2000;   // dezelfde naam binnen twee kilometer langs de lijn klinkt een keer
  var reisW = {};   // de wijzers voor "Van ... naar ...": pas gemaakt als iemand die keuze gebruikt (dan komt het grotere net)
  var VER_M = 3000;   // verder van de haven ligt er geen wegennet in de proef
  function haal(bestand) { return lever(bestand).then(function (r) { if (!r.ok) throw new Error(bestand); return r.json(); }); }
  // 678/632: wat een route nodig heeft halen we EEN keer per bezoek: we onthouden de belofte. Vraagt iemand het nog eens (of tegelijk), dan krijgt hij dezelfde.
  // Mislukt het, dan onthouden we niets en probeert de volgende vraag het opnieuw.
  var EENS = {};
  function eens(pad) { return EENS[pad] || (EENS[pad] = haal(pad).catch(function (e) { delete EENS[pad]; throw e; })); }
  // ---- 678/616: voorladen. Heb je een voertuig gekozen, dan ligt de kaart daarvoor al klaar als je op "Maak route" tikt: in een
  // rustig moment, een bestand tegelijk, nooit tijdens een rit. WAT en OF rekent voorladen.js; hier alleen ophalen en bewaren.
  var VL = window.LRVoorladen, VOORAF = { rij: [], bezig: {}, vers: {}, gehad: {}, wil: {}, loopt: false, nr: 0, eerst: 0, stop: null };
  // Een bestand voor de app: ligt het al klaar (een vak, of net voorgeladen), dan uit de opslag, anders van internet.
  function lever(pad) {
    if (VOORAF.bezig[pad]) { VOORAF.wil[pad] = 1; return VOORAF.bezig[pad].then(function () { return lever(pad); }); }   // nooit twee keer tegelijk
    var net = function () {
      return fetch(pad).then(function (r) {
        if (r.ok) VOORAF.gehad[pad] = 1;
        if (r.ok && window.caches && VL.isVak(pad) && voorafMag()) { var k = r.clone(); caches.open(K.OPSLAG).then(function (c) { return c.put(pad, k); }).catch(function () { /* geen ruimte: dan een andere keer */ }); }
        return r;
      });
    };
    VOORAF.rij = VOORAF.rij.filter(function (x) { return x !== pad; });
    if (!window.caches || !(VL.isVak(pad) || VOORAF.vers[pad])) return net();
    return caches.open(K.OPSLAG).then(function (c) { return c.match(pad); }).then(function (r) { return r || net(); }, net);
  }
  function omgeving() {
    var c = navigator.connection || {}, minder = false;
    try { minder = window.matchMedia('(prefers-reduced-data: reduce)').matches; } catch (e) { minder = false; }
    return { saveData: c.saveData === true, effectiveType: c.effectiveType || '', minderData: minder,
      zichtbaar: document.visibilityState !== 'hidden', ritLoopt: !!((RIT && RIT.loopt) || VEER.loopt) };
  }
  function voorafKeuze() { return lees(I.een('vooraf').sleutel); }
  function voorafMag() { return VL.mag(omgeving(), voorafKeuze()).mag; }
  function rustig(f) { if (window.requestIdleCallback) window.requestIdleCallback(f, { timeout: 3000 }); else setTimeout(f, 1500); }
  // Na een ander voertuig, begin of tijd: de lijst opnieuw.
  // 678/632: een route waar iemand op wacht gaat VOOR op het voorladen: zolang `werk` loopt begint er niets nieuws, en een bestand dat vooraf aan het laden is en
  // dat deze route niet nodig heeft breken we af (het komt daarna weer aan de beurt).
  function gaatVoor(werk) {
    var klaar = function () { if (!--VOORAF.eerst) voorlaadVolgende(); };
    VOORAF.eerst++; werk.then(klaar, klaar); return werk;
  }
  function voorlaadStil() { if (VOORAF.stop && !VOORAF.wil[VOORAF.stop.pad]) VOORAF.stop.af(); }
  function voorlaad() {
    var nr = ++VOORAF.nr, v = voertuigNu;
    if (!$('#maat').hidden && window.caches && voorafMag()) { if (keuze.vorm === 'rondje') { loopBestanden(); loopVooruit(); } else { reisBestanden(); reisVooruit(); } }   // je staat op het scherm: niet wachten op een rustig moment
    VOORAF.rij = [];
    if (!v || !window.caches || !voorafMag()) return;
    var lijst = v !== 'lopen' && v !== 'fiets' && v !== 'auto' ? Promise.resolve(VL.wat(v)) : Promise.all([laad(), maatLaad()]).then(function (d) {
      var start = (keuze.start === 'hier' && keuze.plek) || (keuze.start === 'plek' && keuze.loopPlek) || haven(d[1]);
      return VL.wat(v, d[0].loop, start, rondMinuten(), d[0].rij, M.bereikKm(keuze.vervoer === 'auto' ? 'auto' : 'fietsen', rondMinuten()));
    });
    lijst.then(function (l) { if (nr !== VOORAF.nr) return; VOORAF.rij = l.filter(function (p) { return !VOORAF.gehad[p] && !VOORAF.vers[p] && !VOORAF.bezig[p] && !EENS[p]; }); voorlaadVolgende(); }, function () { /* dan pas bij Maak route */ });
  }
  function voorlaadVolgende() {
    if (VOORAF.loopt || VOORAF.eerst || !VOORAF.rij.length) return;
    VOORAF.loopt = true;
    rustig(function () {
      var pad = VOORAF.rij[0], klaar = function () { delete VOORAF.bezig[pad]; VOORAF.loopt = false; voorlaadVolgende(); };
      if (!pad || VOORAF.eerst || !voorafMag()) { VOORAF.loopt = false; return; }
      VOORAF.rij.shift();
      if (EENS[pad]) { klaar(); return; }   // intussen al gevraagd
      var ac = window.AbortController ? new AbortController() : null, af = false;
      VOORAF.stop = { pad: pad, af: function () { af = true; if (ac) ac.abort(); } };
      VOORAF.bezig[pad] = caches.open(K.OPSLAG).then(function (c) {
        return (VL.isVak(pad) ? c.match(pad) : Promise.resolve(null)).then(function (hit) {   // een vak verandert nooit; het wegennet wel
          return hit || fetch(pad, { priority: 'low', signal: ac ? ac.signal : undefined }).then(function (r) { if (!r.ok) throw new Error(pad); return c.put(pad, r); });
        });
      }).then(function () { VOORAF.vers[pad] = 1; }, function () { if (af) VOORAF.rij.push(pad); /* anders geen bereik of geen ruimte: dan pas bij Maak route */ }).then(function () { VOORAF.stop = null; klaar(); });
    });
  }
  // Download voor onderweg: de vakken rond de haven van Stavoren en die je nu gebruikte, of allemaal.
  function downloadVakken(alles) {
    return Promise.all([laad(), maatLaad()]).then(function (d) {
      var ix = d[0].loop, bij = [haven(d[1])].concat([keuze.plek, keuze.loopPlek].filter(function (p) { return p && LT.dekt(ix, p); }));   // 678/626: ook rond je eigen beginpunt
      var l = alles ? Object.keys(ix.vakken) : LT.nodig(ix, bij, 10).concat(Object.keys(loopVakken));
      return VL.schoneVakken(l.map(function (k) { return LT.pad(ix, k); }));
    }, function () { return []; });
  }
  function klaarzetToon() {
    var reden = voorafKeuze() ? '' : VL.spaart(omgeving()), aan = !reden && instel('vooraf') === 'aan', b = $('[data-instel="vooraf"]');
    b.setAttribute('aria-checked', aan ? 'true' : 'false'); b.querySelector('b').textContent = aan ? '✓ Aan' : '✕ Uit';
    $('#voorafZin').textContent = reden === 'databesparing' ? 'Uit: je telefoon spaart data. Tik om hem toch aan te zetten.'
      : reden ? 'Uit: je internet is nu traag. Tik om hem toch aan te zetten.'
      : aan ? 'De kaart ligt dan al klaar. Dat kost wat data.' : 'De kaart komt pas als je een route maakt.';
  }
  function voorafWissel() {
    var aan = $('[data-instel="vooraf"]').getAttribute('aria-checked') === 'true';
    bewaar(I.een('vooraf').sleutel, aan ? 'uit' : 'aan'); klaarzetToon(); voorlaad();
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') voorlaad(); });
  if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', function () { voorlaad(); if (!$('#instel').hidden) klaarzetToon(); });
  function maatLaad() {
    if (maatGegevens) return Promise.resolve(maatGegevens);
    return eens('maat-stavoren.json').then(function (l) { maatGegevens = l; return l; });
  }
  function haven(l) { return l.plekken.filter(function (p) { return p.id === l.start; })[0]; }
  function maatMeld(t) { uitlegWeg(); $('#startZin').textContent = ''; $('#maatMelding').textContent = t; $('#maatVer').hidden = true; }
  // 678/621: te ver voor dit voertuig: een zin met een knop. Pas na de tik verandert er iets.
  var verNaar = '';
  function verToon(vak, zin, naar) {
    verNaar = naar;
    var v = $(vak); v.querySelector('span').textContent = zin;
    v.querySelector('button').textContent = naar === 'fietsen' ? 'Kijk met de fiets' : 'Kijk met de auto';
    v.hidden = false;
  }
  function verAnder() {
    var id = verNaar === 'fietsen' ? 'fiets' : 'auto';
    kiesVoertuig(id); maatOpen('vannaar');
    vulPlaatsen().then(reisMaak);
  }
  // De tijd die bij je keuze hoort: de minuten, of die van de kilometers.
  function rondMinuten() { return keuze.km ? R.minutenVan(keuze.vervoer, keuze.km * 1000) : keuze.minuten; }
  function kmKnoppen() {
    var l = KM_KEUS[keuze.vervoer] || []; if (l.indexOf(keuze.km) < 0 && Z.eigenKm(keuze.km) !== keuze.km) keuze.km = 0;
    $('#kmKnoppen').replaceChildren.apply($('#kmKnoppen'), l.map(function (n) { return el('button', n + ' km', { type: 'button', 'data-keuze': 'km', 'data-waarde': String(n) }); }));
  }
  // 678/633: een eigen getal. Tijdens het typen laten we het vakje met rust; pas na het typen zetten we het netjes.
  function kmVeld() { var v = $('#kmEigen'); if (document.activeElement !== v) v.value = keuze.km ? String(keuze.km) : ''; }
  function kmZet(n, zin) { keuze.km = n; maatMeld(''); tekenKeuzes(); $('#kmEigenZin').textContent = zin || ''; }
  function kmStapDoe(stap) { $('#kmEigen').blur(); kmZet(Z.kmStap(keuze.km, stap)); }
  function kmTypt() {
    var t = $('#kmEigen').value.trim(), n = Z.eigenKm(t);
    kmZet(n, Number(t.replace(',', '.')) > Z.KM_MAX ? 'Hoogstens 60 kilometer.' : t && !n ? 'Typ een getal van 1 tot 60.' : '');
  }
  function tekenKeuzes() {
    kmKnoppen(); kmVeld();
    document.querySelectorAll('[data-keuze]').forEach(function (b) {
      var s = b.dataset.keuze, w = b.dataset.waarde;
      var aan = s === 'minuten' ? !keuze.km && String(keuze.minuten) === w : s === 'thema' ? keuze.themas.indexOf(w) >= 0 : s === 'heenterug' ? keuze.terug : s === 'verhard' ? keuze.verhard : String(keuze[s]) === w;
      b.setAttribute('aria-pressed', aan ? 'true' : 'false');
    });
    $('#weegFiets').hidden = keuze.vervoer === 'auto'; $('#weegAuto').hidden = keuze.vervoer !== 'auto';
    maatNuToon(); voorlaad();
    document.querySelectorAll('[data-vorm]').forEach(function (e) { e.hidden = e.dataset.vorm !== keuze.vorm || (e.hasAttribute('data-loop') && keuze.vervoer !== 'wandelen') || (e.hasAttribute('data-rijd') && keuze.vervoer === 'wandelen'); });
  }
  // 678/586: een vraag per scherm. De rest heeft een goede stand als begin; wat dat nu is staat in een zin, en Meer keuzes klapt het open.
  function maatNuToon() {
    var t = keuze.themas.map(function (w) { return $('[data-keuze="thema"][data-waarde="' + w + '"]').textContent; }), rond = keuze.vorm === 'rondje';
    var b = keuze.start === 'hier' ? 'Je begint waar je nu bent.' : keuze.start === 'plek' && keuze.loopPlek ? 'Je begint bij ' + keuze.loopPlek.naam + '.' : 'Je begint bij Stavoren haven.';
    var p = keuze.rondVia.length; if (rond) b += (p ? ' Je gaat langs ' + (p === 1 ? 'het punt dat' : 'de ' + p + ' punten die') + ' je zelf koos.' : '') + (keuze.km ? ' Je rondje wordt hoogstens ' + keuze.km + ' km.' : '');
    $('#maatNu').textContent = (rond ? b + ' ' : '') + (t.length ? 'Je hoort over: ' + t.join(', ') + '.' : 'Je hoort over van alles.');
  }
  function maatMeer(open) {
    var ja = typeof open === 'boolean' ? open : $('#maatMeer').hidden; $('#maatMeer').hidden = !ja; $('#maat').classList.toggle('open', ja);
    $('[data-knop="maatMeer"]').setAttribute('aria-expanded', ja ? 'true' : 'false'); $('[data-knop="maatMeer"]').textContent = ja ? 'Minder keuzes' : 'Meer keuzes';
  }
  // 678/712: waar "Van ... naar ..." uit kiest: de plaatsen met een pagina, en de plaatsen waar de gids alleen een verhaal heeft.
  function teKiezen(d) { return d.plaatsen.concat(d.reisPlaatsen || []); }
  function zonderPagina(van, naar) { return ((data && data.reisPlaatsen) || []).some(function (p) { return p.slug === van || p.slug === naar; }); }
  // De twee keuzelijsten van "Van ... naar ...": die plaatsen, op naam.
  function vulPlaatsen() {
    return laad().then(function (d) {
      var pl = teKiezen(d).sort(function (a, b) { return a.naam.localeCompare(b.naam, 'nl'); });
      [['#vnVan', 'van', ''], ['#vnNaar', 'naar', 'Kies een plaats']].forEach(function (x) {
        var sel = $(x[0]);
        if (sel.options.length) return;
        if (x[2]) sel.appendChild(el('option', x[2], { value: '' }));
        pl.forEach(function (p) { sel.appendChild(el('option', p.naam, { value: p.slug })); });
        sel.value = keuze[x[1]];
        sel.addEventListener('change', function () {
          maatMeld('');
          var mijn = /^__m(\d+)$/.exec(sel.value);
          if (mijn) { vnEigen(x[1], sel.mijn[Number(mijn[1])]); return; }
          keuze[x[1]] = sel.value;
          if (sel.value !== EIGEN_PLEK) { vnEigen(x[1], null); if (x[1] === 'van') $('#vnVanUit').textContent = ''; }   // de zin over je eigen plek geldt niet meer
        });
      });
    });
  }
  function maatOpen(vorm) { ZOEKNR++;
    if (!V.mag(voertuigNu, vorm)) return;   // deze keuze hoort niet bij dit voertuig
    keuze.vorm = vorm; keuze.vervoer = vNu().vervoer; maatMeld('');
    $('#maatKop').textContent = vorm === 'vannaar' ? 'Van … naar …' : 'Een rondje';
    $('#start').hidden = true; $('#maat').hidden = false; maatMeer(false); tekenKeuzes(); window.scrollTo(0, 0); maatLaad().catch(function () {});
    viaLijst();
    if (vorm === 'rondje') vulLoopStart();
    else if (keuze.start === 'plek') { keuze.start = 'haven'; keuze.loopPlek = null; tekenKeuzes(); }
    if (vorm === 'vannaar') vulPlaatsen().then(vulMijn).catch(function () { maatMeld('De plaatsen zijn nu niet te laden.'); });
  }
  function maatTerug() { $('#maat').hidden = true; $('#start').hidden = false; window.scrollTo(0, 0); }
  function kiesKnop(soort, waarde) {
    maatMeld(''); $('#kmEigenZin').textContent = '';
    if (soort === 'thema') {
      var i = keuze.themas.indexOf(waarde);
      if (i >= 0) keuze.themas.splice(i, 1); else keuze.themas.push(waarde);
    } else if (soort === 'minuten') { keuze.minuten = Number(waarde); keuze.km = 0; }
    else if (soort === 'km') keuze.km = keuze.km === Number(waarde) ? 0 : Number(waarde);   // nog een tik = weer op tijd
    else if (soort === 'heenterug') keuze.terug = !keuze.terug;
    else if (soort === 'verhard') keuze.verhard = !keuze.verhard;
    else keuze[soort] = waarde;
    tekenKeuzes();
    if (soort === 'start') loopStartWeg();
    if (soort === 'start' && waarde === 'hier') zoekPlek();
  }
  // 678/637: de zin over je plek staat bij de knop waar je tikte. Onderaan het scherm leek het alsof de knop niets deed.
  function startMeld(z) { maatMeld(''); $('#startZin').textContent = z; }
  function terugNaarHaven(zin) { keuze.start = 'haven'; keuze.plek = null; tekenKeuzes(); startMeld(zin); }
  $('#kmEigen').addEventListener('input', kmTypt);
  $('#kmEigen').addEventListener('change', function () { this.value = keuze.km ? String(keuze.km) : ''; });
  $('#kmEigen').addEventListener('keydown', function (e) { if (e.key === 'Enter') this.blur(); });
  function zoekPlek() {
    keuze.plek = null;
    var mis = function (z) {
      terugNaarHaven(z);
      laatsteKnop($('#startZin'), function (p) {
        laad().then(function (d) {
          if (!LT.dekt(d.loop, p)) { maatMeld(keuze.vervoer === 'wandelen' ? LOOP.buiten : LOOP.buitenRijd); return; }
          loopStartWeg(); loopBegin({ naam: 'je laatste plek', lat: p.lat, lon: p.lon });
          startMeld('Je begint bij je laatste plek.');
        });
      });
    };
    if (!navigator.geolocation) { mis('Deze telefoon kan zijn plek niet doorgeven. Je begint bij de haven.'); return; }
    startMeld('Even kijken waar je bent...');
    navigator.geolocation.getCurrentPosition(function (pos) {
      var p = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      onthoudPlek(p.lat, p.lon);
      Promise.all([maatLaad(), laad()]).then(function (g) {
        var l = g[0];
        if (keuze.start !== 'hier') return;   // intussen toch de haven gekozen
        if (!LT.dekt(g[1].loop, p)) { terugNaarHaven(keuze.vervoer === 'wandelen' ? 'Hier ken ik de wandelpaden niet. Ik ken ze in Friesland. Je begint bij de haven van Stavoren.' : 'Hier ken ik de wegen niet. Ik ken ze in Friesland. Je begint bij de haven van Stavoren.'); return; }
        keuze.plek = p; startMeld('Ik weet waar je bent. Je begint en eindigt hier.'); voorlaad();   // 678/626: de wandelkaart van HIER, niet die van de haven
      }, function () { terugNaarHaven('De plekken zijn nu niet te laden.'); });
    }, function (fout) { mis('Ik krijg je plek niet. Je begint bij de haven.'); plekMis(fout, $('#startZin')); $('#startZin').scrollIntoView({ block: 'nearest' }); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }
  // 678/614: de laag voor de fiets (fietsnetwerk en drukke wegen, een eigen bestand van OpenStreetMap): alleen voor wie fietst, naast het net gelegd in een
  // kopie. Lukt hij niet, of hoort hij niet bij dit net, dan rekenen we zonder; het scherm zegt dan dat we niet weten of een weg druk is.
  var netMetLaag = {};
  function fietsNet(net, bestand, vervoer) {
    if ((vervoer || keuze.vervoer) !== 'fietsen') return Promise.resolve(net);
    if (netMetLaag[bestand]) return Promise.resolve(netMetLaag[bestand]);
    return eens(bestand).then(function (l) { var n = M.metLaag(net, l); if (n) netMetLaag[bestand] = n; return n || net; }, function () { return net; });
  }
  var LAAG_BRON = 'Fietsnetwerk en drukke wegen: © OpenStreetMap-bijdragers (ODbL).', LAAG_MIS = 'Of een weg druk is weet ik nu niet.';
  function metLaatste() { return keuze.start === 'plek' && !!keuze.loopPlek && keuze.loopPlek.naam === 'je laatste plek'; }
  function maatWijzer() {
    var v = keuze.vervoer;
    if (wijzers[v]) return Promise.resolve(wijzers[v]);
    return haal('net-stavoren.json').then(function (net) { return fietsNet(net, 'laag-stavoren.json'); }).then(function (net) {
      var w = M.wegwijzer(window.Trekkerroute, net, v);
      if (v !== 'fietsen' || net.randen.lf) wijzers[v] = w;   // zonder laag proberen we het de volgende keer weer
      return w;
    }).catch(function () { return M.wegwijzer(null, null, v); });   // niet bewaren: de volgende keer proberen we het weer
  }
  // ---- "Van ... naar ...": de toeristische weg tussen twee plaatsen. Het grotere wegennet komt pas nu (een halve megabyte).
  // Het net van Stavoren tot Sneek: op EEN plek opgehaald, een keer per bezoek.
  var reisNetKlein = null;
  function kleinNet() { return reisNetKlein ? Promise.resolve(reisNetKlein) : eens('net-ver.json').then(function (net) { reisNetKlein = net; return net; }); }
  function reisWijzer(v) {
    if (reisW[v]) return Promise.resolve(reisW[v]);
    return kleinNet().then(function (net) { return fietsNet(net, 'laag-ver.json'); }).then(function (net) {
      var w = M.reiswijzer(window.Trekkerroute, net, v);
      if (v !== 'fietsen' || net.randen.lf) reisW[v] = w;
      return w;
    });
  }
  // 678/567: een EIGEN plek als begin of eind (een adres dat je zocht, of waar je nu bent). Liggen begin en eind allebei
  // ruim tussen Stavoren en Sneek, dan volstaat het kleine net; anders komt het net van heel Friesland (2 MB, een keer).
  // De plek wordt aan het dichtstbijzijnde wegvak gehangen, in een kopie van het net voor deze ene reis.
  var REIS_GROOT_ZIN = 'Ik haal het wegennet van Friesland op (2 MB) en zoek een weg...', REIS_GROOT_MIS = 'Het wegennet van heel Friesland is nu niet te laden. Kies een plek tussen Stavoren en Sneek, of probeer het zo nog eens.';
  var VIA_VER = 'Punt {0} onderweg ligt te ver van een weg die ik ken. Haal het weg of kies een andere plek.';
  var VER_VAN_WEG = ['Je begin ligt te ver van een weg die ik ken. Ik ken de wegen in Friesland.', 'Je doel ligt te ver van een weg die ik ken. Ik ken de wegen in Friesland.'];
  function reisVoor(van, naar, zonderPaden) {
    var via = keuze.via.slice(), punten = [van].concat(via, [naar]);
    // lopen, en alles ligt op de wandelkaart: dan over de paden
    if (keuze.vervoer === 'wandelen' && !zonderPaden && punten.every(function (q) { return LT.dekt(data && data.loop, q); })) {
      return loopNet(punten, REIS_RUIM_KM).then(function (net) {
        var u = M.reisMet(window.Trekkerroute, R.metEigen(net, eigenPaden), 'wandelen', punten), n = punten.length - 1;
        if (!u || u.geweigerd != null) return reisVoor(van, naar, true);
        return { wijzer: u.wijzer, loopnet: true, van: Object.assign({}, van, u.plekken[0]), naar: Object.assign({}, naar, u.plekken[n]), via: u.plekken.slice(1, n), meter: [u.plekken[0].meter, u.plekken[n].meter] };
      }, function () { return reisVoor(van, naar, true); });
    }
    // 678/712: een plaats zonder pagina kan buiten het kleine net liggen: die hangen we aan de weg, net als een eigen plek
    if (!keuze.vanPlek && !keuze.naarPlek && !via.length && !zonderPagina(keuze.van, keuze.naar)) return reisWijzer(keuze.vervoer).then(function (w) { return { wijzer: w, van: van, naar: naar, via: [], meter: [0, 0] }; });
    return (reisGroot(punten) ? Promise.resolve(null) : kleinNet()).then(function (klein) {   // 678/632: weten we al dat het kleine net niet genoeg is, dan halen we het niet eerst op
      if (klein && punten.every(function (q) { return M.inVak(klein.vak, q); })) return fietsNet(klein, 'laag-ver.json');
      if (REIS && REIS.haast) maatMeld(REIS_GROOT_ZIN);
      return groteNet().then(function (net) { return fietsNet(net, 'laag-fiets.json'); }, function () { throw new Error('groot'); });
    }).then(function (net) {
      var u = M.reisMet(window.Trekkerroute, net, keuze.vervoer, punten), n = punten.length - 1;
      if (!u) return { fout: 'De wegenkaart voor deze reis is nu niet te laden. Probeer het zo nog eens.' };
      if (u.geweigerd != null) return { fout: u.geweigerd === 0 ? VER_VAN_WEG[0] : u.geweigerd === n ? VER_VAN_WEG[1] : VIA_VER.replace('{0}', u.geweigerd) };
      return { wijzer: u.wijzer, van: Object.assign({}, van, u.plekken[0]), naar: Object.assign({}, naar, u.plekken[n]), via: u.plekken.slice(1, n), meter: [u.plekken[0].meter, u.plekken[n].meter] };
    }, function (e) { return { fout: e && e.message === 'groot' ? REIS_GROOT_MIS : 'De wegenkaart voor deze reis is nu niet te laden. Probeer het zo nog eens.' }; });
  }
  // 678/632: heb je een begin en een doel, dan zoekt de telefoon de weg alvast, in een rustig moment. Tik je op "Maak mijn route", dan ligt hij klaar. Zelfde
  // regels als het rondje (loopVooruit): alleen als voorladen mag, en verander je iets, dan telt het oude niet meer.
  var REIS = null, reisKlok = 0;   // { s: sleutel, haast, werk: belofte van reisVoor met Mooi en Snel erbij }
  function reisSleutel() { return JSON.stringify([keuze.vervoer, keuze.van, keuze.vanPlek, keuze.naar, keuze.naarPlek, keuze.via, keuze.terug, keuze.vervoer === 'wandelen' ? eigenPaden : 0]); }
  function reisReken(haast) {
    var s = reisSleutel();
    if (REIS && REIS.s === s) { if (haast) REIS.haast = true; if (haast && !REIS.af) maatMeld('Ik zoek een weg...'); return REIS.werk; }
    var ik = REIS = { s: s, haast: haast }, rust = function (x) { return ik.haast ? x : new Promise(function (k) { rustig(function () { k(x); }); }); };
    var geldt = function (x) { if (REIS !== ik || s !== reisSleutel()) throw new Error('anders'); return x; };
    ik.werk = laad().then(rust).then(geldt).then(function (d) {
      var plaats = function (slug) { return teKiezen(d).filter(function (p) { return p.slug === slug; })[0]; };
      return reisVoor(keuze.vanPlek || plaats(keuze.van), keuze.naarPlek || plaats(keuze.naar));
    }).then(rust).then(function (w) {
      if (w.fout) { if (REIS === ik) REIS = null; return w; }   // niet onthouden: de volgende keer proberen we het weer
      geldt(); w.mooi = reisUitkomst(w, false); return Promise.resolve(w).then(rust).then(function () { geldt(); w.snel = w.mooi.geweigerd ? null : reisUitkomst(w, true); ik.af = true; if (!ik.haast) rustig(function () { if (REIS === ik && !w.mooi.geweigerd) A.vanBenen(window.Trekkerroute, w.wijzer.graf, w.mooi.benen); }); return w; });   // de kruispunten alvast tellen
    });
    ik.werk.catch(function () { if (REIS === ik) REIS = null; });
    return ik.werk;
  }
  function reisUitkomst(w, snel) {
    var wijzers = {}; wijzers[keuze.vervoer] = w.wijzer;
    return M.vanNaar(wijzers, { van: w.van, naar: w.naar, via: w.via, vervoer: keuze.vervoer, terug: keuze.terug, snel: snel });
  }
  function reisVooruit() {
    clearTimeout(reisKlok);
    reisKlok = setTimeout(function () {
      if (!voorafMag() || !window.caches) return;
      if (!$('#trekker').hidden) { trVooruit(); return; }
      if ($('#maat').hidden || keuze.vorm !== 'vannaar' || !keuze.naar || (REIS && REIS.s === reisSleutel())) return;
      reisBestanden(); reisReken(false).catch(function () { /* dan pas na de tik */ });
    }, 300);
  }
  // elke keuze op deze twee schermen is een tik of een andere regel in een lijst
  ['click', 'change'].forEach(function (soort) { document.addEventListener(soort, function (e) { if (e.target && e.target.closest && e.target.closest('#maat, #trekker, #wijs')) reisVooruit(); }); });
  function reisGroot(punten) { return !!(data && data.verVak) && !punten.every(function (q) { return M.inVak(data.verVak, q); }); }
  // 678/632: wat deze reis nodig heeft, tegelijk (zie loopBestanden). `tik` = iemand wacht erop.
  function reisBestanden(tik) {
    var fiets = keuze.vervoer === 'fietsen', eigen = !!(keuze.vanPlek || keuze.naarPlek || keuze.via.length || zonderPagina(keuze.van, keuze.naar)), via = keuze.via.slice(), vp = keuze.vanPlek, np = keuze.naarPlek, vs = keuze.van, ns = keuze.naar;
    var werk = Promise.all([maatLaad(), streekLaad(), laad().then(function (d) {
      var een = function (slug) { return teKiezen(d).filter(function (p) { return p.slug === slug; })[0]; }, punten = [vp || een(vs)].concat(via, [np || een(ns)]).filter(Boolean), af = punten.length === via.length + 2, w;
      if (keuze.vervoer === 'wandelen' && punten.every(function (q) { return LT.dekt(d.loop, q); })) w = af ? LT.nodig(d.loop, punten, REIS_RUIM_KM).map(function (k) { return eens(LT.pad(d.loop, k)); }) : [];
      else if (eigen && reisGroot(punten)) w = [groteNet(), fiets ? eens('laag-fiets.json') : null];
      else w = [kleinNet(), fiets ? eens('laag-ver.json') : null];
      if (tik) voorlaadStil();
      return Promise.all(w);
    })]).catch(function () { /* bij het rekenen komt de zin op het scherm */ });
    return tik ? gaatVoor(werk) : werk;
  }
  function reisMaak() {
    if (!keuze.naar) { maatMeld('Kies eerst waar je heen wilt.'); return Promise.resolve(); }
    maatMeld('Ik haal de wegenkaart op en zoek een weg...');
    reisBestanden(true);
    var geldt = wachtMerk();
    // De plekken buiten Stavoren: lukt dat bestand niet, dan gaat de reis door met alleen de plaatsen.
    return Promise.all([laad(), maatLaad(), streekLaad(), reisReken(true)]).then(function (d) {
      if (!geldt()) return false;
      var voor = RIT; reisToon(d, d[3]); return RIT !== voor;
    }).catch(function (e) {   // 'anders' = je koos intussen iets anders: dat is geen kapotte kaart
      if (geldt()) maatMeld(e && e.message === 'anders' ? '' : 'De wegenkaart voor deze reis is nu niet te laden. Probeer het zo nog eens.');
    });
  }
  // Onderweg: de plaatsen, en de plekken van de lijst. Een verhaal dat hier gemeld is telt niet mee. d = [data, maat, streek].
  function plekkenLijst(d, erbij) {
    return d[0].plaatsen.map(function (p) { return { id: 'plaats-' + p.slug, naam: p.naam, lat: p.lat, lon: p.lon, themas: [], verhalen: [], plaats: true, altijd: true }; })
      .concat(d[1].plekken.concat(d[2].plekken).map(function (p) {
        return Object.assign({}, p, { verhalen: p.verhalen.filter(function (v) { return v.status === 'goedgekeurd'; })
          .map(function (v) { return magVerhaal(p, v) ? v : Object.assign({}, v, { status: 'twijfel' }); }) });
      })).concat(erbij || []);
  }
  function plekkenLangs(d, lijn, cum, themas, erbij) {
    var kandidaten = plekkenLijst(d, erbij), langs = M.langsLijn(lijn, cum, kandidaten, themas);
    var stops = langs.map(function (x) { return kandidaten.filter(function (p) { return p.id === x.id; })[0]; });
    // Dezelfde naam vlak na elkaar (een plaats en een stop in die plaats): een keer. Een verhaal gaat voor, dan de plaats zelf.
    var houd = [];
    stops.forEach(function (s, i) {
      var eerder = houd.filter(function (j) { return naamVan(stops[j]) === naamVan(s) && langs[i].meter - langs[j].meter <= ZELFDE_NAAM_M; })[0];
      if (eerder == null) { houd.push(i); return; }
      var beter = (hoorbaar(s) && !hoorbaar(stops[eerder])) || (!hoorbaar(s) && !hoorbaar(stops[eerder]) && s.plaats && !stops[eerder].plaats);
      if (beter) houd[houd.indexOf(eerder)] = i;
    });
    houd.sort(function (a, b) { return a - b; });
    return { sm: houd.map(function (i) { return langs[i]; }), stops: houd.map(function (i) { return stops[i]; }) };
  }
  function streekLaad() { return eens('maat-streek.json').catch(function () { return { plekken: [] }; }); }
  // `ander` (678/623) = { u, wijzer }: de andere route die je koos, in plaats van de mooie of de snelle weg
  function reisToon(d, w, ander) {
    if (w.fout) { maatMeld(w.fout); return; }
    var van = w.van, naar = w.naar;
    // 678/592: Mooi en Snel allebei uitgerekend, dan kun je kiezen met de getallen erbij. Is er geen verschil, dan is er niets te kiezen.
    var mooi = w.mooi, kort = w.snel;
    if (mooi.geweigerd) {
      maatMeld(mooi.uitleg);
      var lang = mooi.verM && M.teVer(keuze.vervoer, mooi.verM);
      if (lang) verToon('#maatVer', 'Te voet ben je ongeveer ' + lang.uur + ' uur bezig.', lang.naar);
      return;
    }
    var kiezen = !kort.geweigerd && (Math.abs(mooi.meters - kort.meters) >= STIJL_VERSCHIL_M || Math.abs(mooi.minuten - kort.minuten) >= 2), snel = !ander && kiezen && lees(STIJL_SLEUTEL) === 'snel', u = ander ? ander.u : snel ? kort : mooi;
    // 678/568: een punt dat je zelf koos is onderweg een plek met alleen een naam: je hoort "Punt 1" als je er bent
    var pl = plekkenLangs(d, u.lijn, u.cum, keuze.themas.slice(), w.via.map(function (q, i) { return { id: 'via-' + (i + 1), naam: 'Punt ' + (i + 1), lat: q.lat, lon: q.lon, themas: [], verhalen: [], eigen: true, altijd: true }; }));
    var langs = pl.sm, stops = pl.stops;
    maatMeld(''); stopRit();
    var uitLaatste = [keuze.vanPlek, keuze.naarPlek].some(function (p) { return p && p.naam === LAATSTE_NAAM; });
    RIT = { uitLaatste: uitLaatste, maat: { reis: u, stukken: u.stukken }, stops: stops, lijn: u.lijn, cum: u.cum, sm: langs, voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: K.ritNamen(stops) };
    RIT.bron = { d: d, w: w };
    if (kiezen) RIT.stijl = { ander: !!ander, snel: snel, mooi: mooi, kort: kort, over: function () { reisToon(d, w); } };
    metAfslagen(ander ? ander.wijzer : snel ? M.snelleWijzer(w.wijzer) : w.wijzer, u.benen);
    if (u.terug) RIT.doel = { m: u.cum[u.keer], naam: naar.naam, lat: u.lijn[u.keer].lat, lon: u.lijn[u.keer].lon };
    eindKies(d, u, naar); stops = RIT.stops;
    $('#maat').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
    kopZet(van.naam + ' naar ' + naar.naam + (keuze.terug ? ' en terug' : ''));
    RIT.via = w.via;
    if (keuze.naarPlek) laatstErbij(keuze.naarPlek);
    $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false;
    $('#ritStand').textContent = u.uitleg;
    langsToon(u.langs, snel);
    var ver = M.teVer(keuze.vervoer, u.meters, u.minuten);
    if (ver) verToon('#ritVer', ver.zin, ver.naar);
    var zinnen = u.langs ? [snel ? 'Dit is de kortste weg.' : 'Dit is de toeristische weg.'].concat(snel ? [] : ['Ik koos liever het fietsnetwerk en een vrij fietspad dan een pad langs een drukke weg.', 'De omweg is hoogstens de helft langer dan de kortste weg.'], LAAG_BRON) : snel ? [keuze.vervoer === 'auto' ? 'Dit is de snelste weg. Die kan over de snelweg gaan.' : 'Dit is de kortste weg. Die kan langs een drukke weg gaan.'].concat(w.loopnet ? [R.overZin(w.wijzer.net, [].concat.apply([], u.benen.map(function (b) { return b.randen; }))), LOOP.bron] : []) : w.loopnet ? [LOOP.weeg, R.overZin(w.wijzer.net, [].concat.apply([], u.benen.map(function (b) { return b.randen; }))), LOOP.bron] : ['Dit is de toeristische weg: liever ' + (keuze.vervoer === 'auto' ? '' : 'een fietspad, ') + 'een dijk, een smalle weg of een dorpskern dan de drukke weg' + (keuze.vervoer === 'auto' ? ', en nooit de snelweg.' : '.'),
      'De omweg is hoogstens de helft langer dan de kortste weg' + (keuze.vervoer === 'auto' ? ' zonder snelweg.' : '.'),
      'Of een weg langs het water loopt weet ik niet: dat staat niet in de wegenkaart.'];
    if (ander) zinnen = ['Dit is de andere route. Hij gaat voor een groot deel over andere wegen.'].concat(u.langs ? LAAG_BRON : [], w.loopnet ? [R.overZin(w.wijzer.net, N.alleRanden(u.benen)), LOOP.bron] : []);
    if (keuze.vervoer === 'fietsen' && !u.langs) zinnen.push(LAAG_MIS);
    if (keuze.vervoer === 'wandelen' && !w.loopnet) zinnen.push('Wandelen volgt hier de wegen en fietspaden.');
    zinnen.push(stops.length ? 'Onderweg: ' + stops.length + (stops.length === 1 ? ' plek.' : ' plekken.') + ' Zonder verhaal met bron hoor je alleen de naam.' : 'Onderweg ken ik op deze weg nog geen plekken.');
    if (keuze.themas.length) zinnen.push('Buiten Stavoren ken ik nog geen onderwerpen: daar noem ik elke plek langs je weg.');
    if (w.via.length) zinnen.push('Je gaat langs ' + (w.via.length === 1 ? 'het punt dat' : 'de ' + w.via.length + ' punten die') + ' je zelf koos.' + (keuze.terug ? ' Terug ga je daar niet langs.' : ''));
    // een eigen plek ligt niet altijd aan de weg: zeg waar de lijn begint en ophoudt
    [['begint', 'je begin'], ['eindigt', 'je doel']].forEach(function (x, i) { if (w.meter[i] >= VAN_WEG_ZEG_M) zinnen.push('De lijn ' + x[0] + ' op de weg, ongeveer ' + Math.round(w.meter[i] / 10) * 10 + ' meter van ' + x[1] + '.'); });
    $('#ritUitleg').textContent = zinnen.join(' ');
    $('#ritUitleg').hidden = false; $('#ritPlekken').hidden = false;
    maatLijst(); tekenKaart();
  }
  var VAN_WEG_ZEG_M = 50;
  // 678/712: je bestemming (het keerpunt bij heen en terug): welke plaats is dat, en welke verhalen horen daar?
  function eindKies(d, u, naar) {
    var punt = u.lijn[u.terug ? u.keer : u.lijn.length - 1], plaats = keuze.naarPlek ? M.doelPlaats(d[0].kernen, punt, keuze.naarPlek.naam) : naar.naam;
    if (!plaats) return;
    RIT.eind = { plaats: plaats, punt: { lat: punt.lat, lon: punt.lon }, terug: !!u.terug, plekken: M.eindKeuze(plekkenLijst(d), plaats, punt) };
    eindZet();
  }
  // Na elke nieuwe lijn opnieuw: hoort er nu al een verhaal van de plaats vlak voor het eind bij, dan niets erbij. Anders komt het
  // dichtstbijzijnde dat je nog niet hoorde op het eind van de lijn (stop.eind, zie K.stap).
  function eindZet() {
    var e = RIT && RIT.eind; if (!e) return;
    var los = {}; RIT.stops.forEach(function (s) { if (s.eind && !RIT.gehad[s.id]) los[s.id] = 1; });
    RIT.stops = RIT.stops.filter(function (s) { return !los[s.id]; }); RIT.sm = RIT.sm.filter(function (x) { return !los[x.id]; });
    if (RIT.stops.some(function (s) { return s.eind; }) || (RIT.doel && RIT.doel.gezegd)) return;   // al gehoord, of je bent er al geweest
    var eind = RIT.lijn[RIT.lijn.length - 1], o = !e.terug && K.afstandM(eind, e.punt) <= 200 ? { meter: RIT.cum[RIT.cum.length - 1], afstand: 0 } : K.opLijn(RIT.lijn, RIT.cum, e.punt);
    if (!o || o.afstand > 200) return;
    var stopVan = function (id) { return RIT.stops.filter(function (s) { return s.id === id; })[0]; };
    var laatste = RIT.sm.filter(function (x) { var s = stopVan(x.id); return x.meter <= o.meter + 50 && s && hoorbaar(s); }).pop();
    if (laatste && M.heeftNaam(stopVan(laatste.id).naam, e.plaats)) return;
    var p = e.plekken.filter(function (q) { return !RIT.gehad[q.id] && !stopVan(q.id) && hoorbaar(q); })[0];
    if (!p) return;
    var m = Math.min(o.meter, Math.max(0, o.meter - M.EIND_VOOR_M, laatste ? laatste.meter + 1 : 0));
    RIT.sm = RIT.sm.concat([{ id: p.id, meter: m, naastLijn: 0 }]).sort(function (x, y) { return x.meter - y.meter; });
    RIT.stops = RIT.stops.concat([Object.assign({}, p, { eind: true })]);
    RIT.stops = RIT.sm.map(function (x) { return stopVan(x.id); }).filter(Boolean);
    RIT.namen = K.ritNamen(RIT.stops);
  }
  // Voor je vertrekt, onder de afstand: hoeveel er langs een drukke weg gaat en hoeveel over het fietsnetwerk, elke zin op een eigen regel.
  function langsToon(l, snel) {
    var vak = $('#ritLangs'); vak.textContent = ''; vak.hidden = !l;
    M.langsZinnen(l, snel).forEach(function (z) { var s = document.createElement('span'); s.textContent = z; vak.appendChild(s); });
  }
  // 678/641: WAT KLAAR KOMT NADAT JE IETS ANDERS KOOS, DOET NIETS MEER. Een weg zoeken kan lang duren (de kaart moet eerst binnen). Ging je intussen terug, koos
  // je een ander voertuig, tikte je nog eens of begon je een andere rit, dan schoof het oude antwoord toch over je scherm en was die rit weg. `geldt()` zegt of
  // het nog mag: geen nieuwere vraag, dezelfde rit, en (zonder rit) nog op het scherm waar je tikte.
  var ZOEKNR = 0;
  function wachtMerk() {
    var nr = ++ZOEKNR, oud = RIT, v = voertuigNu, scherm = SCHERMEN.filter(function (q) { return !$(q).hidden; })[0];
    return function () { return nr === ZOEKNR && RIT === oud && v === voertuigNu && (!!oud || !scherm || !$(scherm).hidden); };
  }
  function maatMaak() {
    if (keuze.vorm === 'vannaar') { reisMaak(); return; }
    loopMaak();
  }
  // Het rondje over het net van wegen en fietspaden (fiets en auto; voor lopen alleen als de wandelkaart niet te laden is).
  function maatGewoon() {
    if (keuze.start === 'hier' && !keuze.plek) { maatMeld('Ik weet nog niet waar je bent. Wacht even, of kies Stavoren haven.'); return; }
    maatMeld('Ik zoek een route...');
    var geldt = wachtMerk();
    Promise.all([maatLaad(), maatWijzer()]).then(function (d) {
      if (!geldt()) return;
      var l = d[0], w = d[1], h = haven(l);
      var start = keuze.start === 'hier' ? keuze.plek : { lat: h.lat, lon: h.lon };
      // Een verhaal dat hier gemeld is telt ook voor de kiezer niet meer mee.
      var alle = l.plekken.map(function (p) {
        return Object.assign({}, p, { verhalen: p.verhalen.filter(function (v) { return v.status === 'goedgekeurd'; })
          .map(function (v) { return magVerhaal(p, v) ? v : Object.assign({}, v, { status: 'twijfel' }); }) });
      });
      var kan = w.bereikbaar(start, alle);
      var u = M.kies({ minuten: keuze.minuten, vervoer: keuze.vervoer, themas: keuze.themas.slice(), start: start, plekken: kan, afstand: w.afstand });
      if (!u.plekken.length) { maatMeld(u.uitleg); return; }
      var stops = u.plekken.map(function (id) { return alle.filter(function (p) { return p.id === id; })[0]; });
      var r = M.rondje(w, start, stops, { ruimteM: M.ruimteM(keuze.minuten, u, keuze.vervoer) }), tijd = M.rondjeTijd(u, r, keuze.vervoer);
      maatMeld(''); stopRit();
      RIT = { uitLaatste: metLaatste(), maat: { uitkomst: u, stukken: r.stukken }, stops: stops, lijn: r.lijn, cum: r.cum, sm: r.sm, voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: K.ritNamen(stops) };
      metAfslagen(w, r.benen);
      $('#maat').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
      kopZet('Jouw route'); $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false;
      $('#ritStand').textContent = 'Ongeveer ' + tijd.minuten + ' minuten, ' + K.afstandTekst(tijd.meters).replace('op ', '') + ', ' + stops.length + (stops.length === 1 ? ' plek.' : ' plekken.');
      var zinnen = [u.uitleg.replace(/^\d+ plek(ken)?\. ?/, ''), 'Een rondje: je eindigt waar je begint.', M.dubbelZin(r.dubbelDeel)];
      var lg = keuze.vervoer === 'fietsen' ? M.langs(w.net, [].concat.apply([], r.benen.map(function (b) { return b.randen || []; }))) : null;
      langsToon(lg, true);   // een regel boven Start, dan blijft die knop in beeld; het fietsnetwerk staat in de uitleg eronder
      if (keuze.vervoer === 'fietsen') zinnen.push(lg ? M.langsZinnen(lg)[1] + ' Ik koos liever het fietsnetwerk en een vrij fietspad dan een pad langs een drukke weg. ' + LAAG_BRON : LAAG_MIS);
      if (keuze.vervoer === 'wandelen') zinnen.push('Wandelen volgt in de proef de wegen en fietspaden.');
      zinnen.push(keuze.vervoer === 'wandelen' ? LOOP.mis : LOOP.misRijd);
      if (kan.length < alle.length) zinnen.push('Bij ' + (alle.length - kan.length) + ' van de ' + alle.length + ' plekken kun je zo niet komen.');
      if (r.stukken.some(function (s) { return !s.weg; })) zinnen.push('De stippellijn is geen weg: daar vond ik er geen. Zoek daar zelf een goede weg.');
      $('#ritUitleg').textContent = zinnen.filter(Boolean).join(' ');
      $('#ritUitleg').hidden = false; $('#ritPlekken').hidden = false;
      maatLijst(); tekenKaart();
    }, function () { if (geldt()) maatMeld('De plekken zijn nu niet te laden. Probeer het zo nog eens.'); });
  }
  // ---- 678/576: een WANDELRONDJE over paden. De wandelkaart (open gegevens van OpenStreetMap, bij het bouwen gemaakt) kent
  // heel Friesland, in vakken (678/610). De app zoekt een paar rondjes en jij kiest. Alles rekent je
  // telefoon zelf. De wandelkaart komt pas als je hem nodig hebt; ligt hij klaar in "Download voor onderweg", dan van daar.
  var R = window.LRRondjes, LT = window.LRLoop, REIS_RUIM_KM = 2, EIGEN_SLEUTEL = 'lrnieuw_paden', eigenPaden = {}, loopNetten = {}, loopVakken = {}, LOOPZOEK = { nr: 0, plekken: [], uit: null, naam: '' };
  var LOOP = { bron: 'De wandelpaden komen van © OpenStreetMap-bijdragers (ODbL).', weeg: 'Ik koos liever een pad of een rustige weg dan een drukke weg.',
    mis: 'De wandelkaart was niet te laden. Dit rondje gaat over wegen en fietspaden.', buiten: 'Daar ken ik de wandelpaden niet. Ik ken ze in Friesland.',
    buitenRijd: 'Daar ken ik de wegen niet. Ik ken ze in Friesland.', misRijd: 'Het wegennet van heel Friesland was niet te laden. Dit rondje begint bij Stavoren.',
    let: 'Kijk zelf goed. Staat er een bord of een hek, dan gaat dat voor.' };
  try { eigenPaden = JSON.parse(localStorage.getItem(EIGEN_SLEUTEL)) || {}; } catch (e) { eigenPaden = {}; }
  function bewaarPaden() { try { localStorage.setItem(EIGEN_SLEUTEL, JSON.stringify(eigenPaden)); } catch (e) { /* dan geldt het tot je de pagina sluit */ } }
  // 678/610: de vakken van het wandelnet rond deze plekken, aan elkaar gelegd. Een vak halen we een keer; hetzelfde stel vakken leggen we een keer aan elkaar.
  // 678/660: wacht tot ze ALLEMAAL klaar of mislukt zijn. Kwam de fout al bij het eerste bestand, dan kreeg een snelle tweede tik de rest van de oude,
  // nog mislukkende aanvragen en stond er meteen weer "niet te laden".
  function samen(l) {
    var fout = null;
    return Promise.all(l.map(function (p) { return Promise.resolve(p).catch(function (e) { fout = fout || e; }); })).then(function (v) { if (fout) throw fout; return v; });
  }
  function loopNet(plekken, km) {
    return laad().then(function (d) {
      var l = LT.nodig(d.loop, plekken, km), s = l.join(' '); if (!l.length) throw new Error('geen vak'); if (loopNetten[s]) return loopNetten[s];
      return samen(l.map(function (k) { loopVakken[k] = 1; return eens(LT.pad(d.loop, k)).catch(function (e) { delete loopVakken[k]; throw e; }); })).then(function (v) { return (loopNetten[s] = LT.voegSamen(v)); });
    });
  }
  // 678/631: het wegennet voor een rondje met de fiets of de auto. Alleen de vakken om je begin: dezelfde wegvakken als uit het hele net, maar zonder dat eerst op
  // te halen en uit te pakken. Zijn het er te veel (twee uur met de auto) of lukt het niet, dan toch het hele net. De laatste drie blijven in het geheugen.
  var rijNetten = [];
  function rijNet(p, km, vervoer) {
    var s = [vervoer, p.lat, p.lon, km].join(' '), oud = rijNetten.filter(function (x) { return x.s === s; })[0];
    if (oud) return Promise.resolve(oud.net);
    function klaar(net) { net = M.uitsnede(net, p, km); if (vervoer !== 'fietsen' || net.randen.lf) rijNetten = [{ s: s, net: net }].concat(rijNetten).slice(0, 3); return net; }
    return laad().then(function (d) {
      var l = LRRij.nodig(d.rij, p, km); if (!l.length) throw new Error('geen vak');
      return samen([vervoer === 'fietsen' ? eens('laag-fiets.json').catch(function () { return null; }) : null].concat(l.map(function (k) { return eens(LRRij.pad(d.rij, k)); }))).then(function (v) { return metKringen(LRRij.voegSamen(d.rij, v.slice(1), v[0])); });
    }).catch(function () { return groteNet().then(function (n) { return fietsNet(n, 'laag-fiets.json', vervoer); }); }).then(klaar);
  }
  // Een ander begin: een dorp uit de lijst, of een adres. De lijst komt uit de gegevens, op naam.
  function vulLoopStart() {
    laad().then(function (d) {
      var sel = $('#loopStart'), lijst = d.loopDorpen;
      if (sel.options.length) return;
      sel.appendChild(el('option', 'Kies een dorp', { value: '' }));
      lijst.forEach(function (p) { sel.appendChild(el('option', p.naam, { value: p.naam })); });
      sel.addEventListener('change', function () {
        var p = lijst.filter(function (x) { return x.naam === sel.value; })[0];
        if (p) loopBegin(p); else if (keuze.start === 'plek') kiesKnop('start', 'haven');
      });
    }, function () {});
  }
  function loopStartWeg() {   // terug naar een van de twee knoppen: het gekozen dorp of adres vervalt
    var sel = $('#loopStart'), oud = sel.querySelector('option[value="' + EIGEN_PLEK + '"]');
    if (oud) oud.remove();
    keuze.loopPlek = null; sel.value = ''; $('#loopUit').textContent = '';
  }
  function loopBegin(p) {
    keuze.start = 'plek'; keuze.plek = null; keuze.loopPlek = { naam: p.naam, lat: p.lat, lon: p.lon };
    tekenKeuzes(); maatMeld('');
  }
  function loopPlekKies(p) {
    laad().then(function (d) {
      if (!LT.dekt(d.loop, p)) { $('#loopUit').textContent = keuze.vervoer === 'wandelen' ? LOOP.buiten : LOOP.buitenRijd; return; }
      loopStartWeg(); loopBegin(p);
      var sel = $('#loopStart');
      if (d.loopDorpen.some(function (x) { return x.naam === p.naam && x.lat === p.lat && x.lon === p.lon; })) { sel.value = p.naam; return; }   // een dorp dat al in de lijst staat
      sel.appendChild(el('option', p.naam, { value: EIGEN_PLEK })); sel.value = EIGEN_PLEK;
    });
  }
  function loopPunten(v) { return [v.start].concat(v.via.filter(function (p) { return K.afstandM(v.start, p) <= R.VIA_VER_KM.wandelen * 1000; })); }
  function rijKm(v) { return Math.max.apply(null, [M.bereikKm(v.vervoer, v.minuten)].concat(v.via.map(function (p) { return K.afstandM(v.start, p) / 1000 + REIS_RUIM_KM; }))); }
  // 678/632: ALLES WAT DIT RONDJE NODIG HEEFT, TEGELIJK. De vakken hangen alleen af van je begin en je tijd; wie eerst op de plekken wacht en dan pas de vakken haalt,
  // wacht op een trage lijn drie keer. Dit haalt alleen op (rekenen doet loopReken) en vraagt niets wat er al is.
  function loopBestanden() {
    var v = { vervoer: keuze.vervoer, via: keuze.rondVia.slice(), minuten: rondMinuten() }, plek = keuze.start === 'hier' ? keuze.plek : keuze.start === 'plek' ? keuze.loopPlek : null;
    if (keuze.start !== 'haven' && !plek) return;
    var stil = function () { /* bij het rekenen komt de zin op het scherm */ };
    gaatVoor(Promise.all([maatLaad(), streekLaad(), v.vervoer === 'wandelen' ? null : eens('rotondes.json'), v.vervoer === 'fietsen' ? eens('laag-fiets.json') : null, laad().then(function (d) {
      return plek || d.haven || maatLaad().then(haven);
    }).then(function (start) {
      v.start = start;
      var l = v.vervoer === 'wandelen' ? LT.nodig(data.loop, loopPunten(v), LT.bereikKm(v.minuten)).map(function (k) { return LT.pad(data.loop, k); }) : LRRij.nodig(data.rij, start, rijKm(v)).map(function (k) { return LRRij.pad(data.rij, k); });
      var werk = l.length || v.vervoer === 'wandelen' ? Promise.all(l.map(eens)) : groteNet();
      voorlaadStil(); return werk;
    })]).catch(stil));
  }
  // 678/631: alles wat het antwoord bepaalt, op een plek. `sleutel` is hetzelfde zolang er niets verandert: dan is het rondje dat we vooruit uitrekenden nog goed.
  function loopVraag() {
    var vervoer = keuze.vervoer, via = keuze.rondVia.slice(), minuten = rondMinuten();
    return Promise.all([maatLaad(), streekLaad()]).then(function (d) {
      var h = haven(d[0]), start = keuze.start === 'hier' ? keuze.plek : keuze.start === 'plek' ? keuze.loopPlek : { lat: h.lat, lon: h.lon };
      var plekken = d[0].plekken.concat(d[1].plekken).map(function (p) {
        return Object.assign({}, p, { verhalen: p.verhalen.filter(function (v) { return v.status === 'goedgekeurd' && magVerhaal(p, v); }) });
      });
      return { vervoer: vervoer, via: via, minuten: minuten, haven: h, start: start, plekken: plekken, meters: keuze.km * 1000, themas: keuze.themas.slice(), verhard: keuze.verhard,
        naam: keuze.start === 'plek' ? keuze.loopPlek.naam : keuze.start === 'hier' ? 'waar je nu bent' : 'Stavoren haven',
        sleutel: JSON.stringify([vervoer, via, minuten, start.lat, start.lon, keuze.km, keuze.themas, keuze.verhard, vervoer === 'wandelen' ? eigenPaden : 0, plekken.map(function (p) { return p.verhalen.length; }).join('')]) };
    });
  }
  // Het zoeken zelf, in stukjes. `gaat()` zegt of het nog nodig is; `rust` = vooruit rekenen: alleen als de telefoon niets anders te doen heeft.
  function loopZoek(v, gaat, rust) {
    // te voet de vakken van de wandelkaart; met de fiets en de auto die van het wegennet (678/631), voor de fiets met de laag erbij (678/614)
    var net = v.vervoer === 'wandelen' ? loopNet(loopPunten(v), LT.bereikKm(v.minuten)) : rijNet(v.start, rijKm(v), v.vervoer);
    return net.then(function (n) {
      if (!gaat()) return null;
      var z = R.zoeker(window.Trekkerroute, v.vervoer === 'wandelen' ? R.metEigen(n, eigenPaden) : n, v.vervoer)
        .begin({ vervoer: v.vervoer, start: v.start, minuten: v.minuten, meters: v.meters, via: v.via, plekken: v.plekken, themas: v.themas, keuzes: { verhard: v.verhard } });
      return new Promise(function (klaar, mis) {
        (function verder() {   // in stukjes rekenen: het scherm blijft op je tikken letten
          try {
            if (!gaat()) { klaar(null); return; }
            var t = Date.now(), vol = rust && rust();
            while (z.stap()) if (vol || Date.now() - t > 40) { if (vol) rustig(verder); else setTimeout(verder, 0); return; }
            klaar(z.uit());
          } catch (e) { mis(e); }
        })();
      });
    });
  }
  // Heb je een begin en een tijd, dan rekenen we het rondje alvast uit: tik je daarna op "Maak mijn rondje", dan ligt het klaar. Alleen als voorladen mag
  // (niet bij databesparing, op 2g of tijdens een rit), en het stopt zodra je iets anders kiest.
  var VOORUIT = null, vooruitNr = 0;   // { sleutel, haast, werk: belofte van de uitkomst }
  function loopVooruit() {
    var nr = ++vooruitNr;
    setTimeout(function () {
      if (nr !== vooruitNr || $('#maat').hidden || keuze.vorm !== 'rondje' || !voorafMag() || !window.caches || (keuze.start === 'hier' && !keuze.plek)) return;
      loopVraag().then(function (v) { if (nr === vooruitNr) loopReken(v, false); }).catch(function () { /* dan pas na de tik */ });
    }, 300);
  }
  function loopReken(v, haast) {
    if (VOORUIT && VOORUIT.sleutel === v.sleutel) { if (haast) VOORUIT.haast = true; return VOORUIT.werk; }
    if (!haast && VOORUIT && VOORUIT.haast && !VOORUIT.af) return VOORUIT.werk;   // je wacht al op een antwoord: dat gaat voor
    var ik = VOORUIT = { sleutel: v.sleutel, haast: haast };
    ik.werk = gaatVoor(loopZoek(v, function () { return VOORUIT === ik; }, function () { return !ik.haast; }));
    ik.werk.then(function () { ik.af = true; }, function () { if (VOORUIT === ik) VOORUIT = null; });
    return ik.werk;
  }
  function loopMaak() {
    maatMeld('Ik zoek een paar rondjes...');
    var nr = ++LOOPZOEK.nr; vooruitNr++;
    function stopt() { return nr !== LOOPZOEK.nr || $('#maat').hidden || keuze.vorm !== 'rondje'; }
    if (keuze.start === 'hier' && !keuze.plek) { maatMeld('Ik weet nog niet waar je bent. Wacht even, of kies Stavoren haven.'); return; }
    loopBestanden();
    loopVraag().then(function (v) {
      return loopReken(v, true).then(function (u) {
        if (stopt() || !u) return;
        if (u.geweigerd) { maatMeld(u.uitleg); return; }
        LOOPZOEK.plekken = v.plekken; LOOPZOEK.naam = v.naam; LOOPZOEK.uit = u; LOOPZOEK.vervoer = v.vervoer; LOOPZOEK.via = v.via; maatMeld(''); loopToon();
      }, function () {   // geen kaart: bij Stavoren het rondje over het kleine net, elders kunnen we niets
        if (stopt()) return;
        if (K.afstandM(v.start, v.haven) <= VER_M && !v.via.length && !keuze.km) maatGewoon(); else maatMeld(v.vervoer === 'wandelen' ? 'De wandelkaart is nu niet te laden. Probeer het zo nog eens.' : 'De kaart is nu niet te laden. Probeer het zo nog eens.');
      });
    }).catch(function () { maatMeld('De plekken zijn nu niet te laden. Probeer het zo nog eens.'); });
  }
  // Een schetsje van de vorm, met een stip waar je begint. Alleen de lijn: de kaart zie je als je kiest.
  function loopSchets(lijn) {
    var cl = Math.cos(lijn[0].lat * Math.PI / 180), xs = lijn.map(function (p) { return p.lon * cl; }), ys = lijn.map(function (p) { return -p.lat; });
    var x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), b = Math.max.apply(null, xs) - x0, h = Math.max.apply(null, ys) - y0, s = 80 / Math.max(b, h, 1e-9);
    function xy(i) { return [(10 + (80 - b * s) / 2 + (xs[i] - x0) * s).toFixed(1), (10 + (80 - h * s) / 2 + (ys[i] - y0) * s).toFixed(1)]; }
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><path d="M' + lijn.map(function (_, i) { return xy(i).join(' '); }).join('L') + '" fill="none" stroke="var(--blauw)" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + xy(0)[0] + '" cy="' + xy(0)[1] + '" r="7" fill="#fff" stroke="#0B3D5C" stroke-width="4"/></svg>';
  }
  function loopToon() {
    var u = LOOPZOEK.uit;
    $('#rondjesZin').textContent = (LOOPZOEK.naam === 'waar je nu bent' ? (u.beginZin ? 'Je vertrekt waar je nu bent.' : 'Je begint en eindigt waar je nu bent.') : u.beginZin ? 'Je vertrekt bij ' + LOOPZOEK.naam + '.' : 'Je begint en eindigt bij ' + LOOPZOEK.naam + '.') + (u.beginZin ? ' ' + u.beginZin : '') + (LOOPZOEK.via.length ? ' Elk rondje gaat langs ' + (LOOPZOEK.via.length === 1 ? 'je punt.' : 'je ' + LOOPZOEK.via.length + ' punten.') : '');
    var nummer = 0;   // 678/626: "Heen en terug" telt niet mee, dus het eerste rondje heet altijd Rondje 1
    $('#rondjesLijst').replaceChildren.apply($('#rondjesLijst'), u.voorstellen.map(function (v, i) {
      var b = el('button', null, { class: 'rondje', 'data-rondje': String(i) });
      b.innerHTML = loopSchets(v.lijn);
      var t = el('span', null, { class: 'tekst' });
      t.appendChild(el('b', v.heenTerug || v.dubbelDeel >= R.HELEMAAL ? 'Heen en terug' : 'Rondje ' + (++nummer)));
      if (v.waarschuwing) t.appendChild(el('span', v.waarschuwing, { class: 'letOp' }));   // bovenaan, met een eigen vorm
      t.appendChild(el('span', v.zin.replace(/^Heen en terug: /, '').replace(/ \d+ procent gaat over het fietsnetwerk[^.]*\./, '').replace(/^./, function (c) { return c.toUpperCase(); })));
      t.appendChild(el('span', v.verhalenZin));
      v.bekend.forEach(function (z) { t.appendChild(el('span', z, { class: 'klein' })); });
      // op de knop alleen het korte deel; de uitleg erbij lees je als je het rondje kiest
      v.let.forEach(function (z) { t.appendChild(el('span', /^[^.]*(?:\.|: )/.exec(z)[0].replace(/: $/, '.'), { class: 'klein let' })); });
      b.appendChild(t);
      b.addEventListener('click', function () { loopKies(i); });
      return b;
    }));
    // van wie de kaart is: te voet de wandelpaden, op de fiets het fietsnetwerk en de drukke wegen (678/614); de auto rekent alleen met de wegen van het Rijk
    var laag = loopLaag();
    $('#rondjesBron').hidden = LOOPZOEK.vervoer !== 'wandelen' && !laag;
    $('#rondjesBronWat').textContent = laag ? 'Fietsnetwerk en drukke wegen:' : 'De wandelpaden komen van';
    $('#rondjesLaagMis').hidden = LOOPZOEK.vervoer !== 'fietsen' || laag;
    $('#maat').hidden = true; $('#rondjes').hidden = false; window.scrollTo(0, 0);
  }
  function loopLaag() { return LOOPZOEK.vervoer === 'fietsen' && !!LOOPZOEK.uit.net.randen.lf; }
  function loopTerug() { $('#rondjes').hidden = true; $('#maat').hidden = false; window.scrollTo(0, 0); }
  function loopKies(i) {
    var u = LOOPZOEK.uit, v = u && u.voorstellen[i];
    if (!v) return;
    // je eigen punten krijgen een nummer in de volgorde waarin je er komt; dat hoeft niet de volgorde te zijn waarin je ze aanwees
    var via = [], stops = v.sm.map(function (x) {
      var m = /^via-(\d)$/.exec(x.id); if (!m) return LOOPZOEK.plekken.filter(function (p) { return p.id === x.id; })[0];
      var q = LOOPZOEK.via[m[1] - 1]; via.push(q); return { id: x.id, naam: 'Punt ' + via.length, lat: q.lat, lon: q.lon, themas: [], verhalen: [], eigen: true, altijd: true };
    });
    stopRit();
    RIT = { uitLaatste: metLaatste(), lus: true, via: via, maat: { loop: true, stukken: v.stukken.slice() }, stops: stops, lijn: v.lijn, cum: v.cum, sm: v.sm.map(function (x) { return Object.assign({}, x); }), voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: K.ritNamen(stops) };
    metAfslagen(M.reiswijzer(window.Trekkerroute, u.net, LOOPZOEK.vervoer), v.benen);
    $('#rondjes').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
    kopZet('Jouw route'); $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false;
    $('#ritStand').textContent = v.zin;
    RIT.waarschuwing = v.waarschuwing;
    $('#ritUitleg').textContent = (v.waarschuwing ? [v.waarschuwing] : []).concat(v.let, v.bekend, [v.verhalenZin, 'Je eindigt waar je begint.', LOOP.let], LOOPZOEK.vervoer === 'wandelen' ? [LOOP.bron] : LOOPZOEK.vervoer === 'fietsen' ? [loopLaag() ? LAAG_BRON : LAAG_MIS] : []).join(' ');
    $('#ritUitleg').hidden = false; $('#ritPlekken').hidden = false;
    maatLijst(); tekenKaart();
  }
  // Onderweg, achter Meer: wat jij van dit pad vindt. Het blijft op je toestel. "Mooi" telt de volgende keer mee; "hier kon ik
  // niet door" zoekt meteen een andere weg, en dat stuk kiest de app daarna niet meer.
  function padKan() { return !!(RIT && RIT.loopt && RIT.maat && RIT.wijzer && M.isLoopnet(RIT.wijzer.net) && RIT.wijzer.net.randen.id); }
  function padOpen() {
    if (!RIT || !RIT.loopt) return;
    puntVeld(false); punt = null;
    ['wegMag', 'wegDicht', 'wegSmal', 'wegWel'].forEach(function (k) {
      $('[data-knop="' + k + '"]').hidden = !wegKan() || (k === 'wegSmal' && RIT.trekker.soort !== 'trekker') || (k === 'wegWel' && RIT.trekker.soort === 'trekker');
    });
    $('[data-knop="andersRit"]').hidden = !andersKan(); andereWegToon(); ['padMooi', 'padDicht'].forEach(function (k) { $('[data-knop="' + k + '"]').hidden = !padKan(); });
    $('#padKeuze').hidden = false; $('#padZin').textContent = '';
    $('#ritMeer').classList.add('padOpen');
  }
  // ---- 678/621: "Bewaar deze plek" onderweg. Het punt komt bij Mijn plekken (alleen op dit toestel). Een naam typ je alleen
  // als je stilstaat; anders heet hij "Punt 1", "Punt 2", ...
  var punt = null;
  function puntVeld(aan) { $('#puntVak').hidden = !aan; $('[data-knop="puntBewaar"]').textContent = aan ? 'Klaar' : 'Bewaar deze plek'; }
  function puntBewaar() {
    if (!$('#puntVak').hidden) { puntNoem(); return; }   // dezelfde knop sluit het naamveld
    if (!RIT || !RIT.hier) { $('#padZin').textContent = TUSSEN_ZIN.wacht; return; }
    var l = mijnPlekken();
    if (l.length >= S.MAX.plekken) { $('#padZin').textContent = 'Je lijst is vol. Haal eerst een plek weg.'; return; }
    var naam = puntNaam(l, 'Punt ', 1);
    punt = { naam: naam, lat: RIT.hier.lat, lon: RIT.hier.lon };
    if (!bewaarJson(PLEK_SLEUTEL, S.erbij(l, punt, 'naam', S.MAX.plekken))) { $('#padZin').textContent = 'Bewaren lukte niet in deze browser.'; punt = null; return; }
    $('#padZin').textContent = 'Bewaard als ' + naam + '. Je vindt hem bij Bewaard.';
    $('#puntNaam').value = ''; puntVeld(!rijdtNu());
  }
  function puntNaam(l, voor, n) { while (l.some(function (x) { return x.naam === voor + n; })) n++; return voor + n; }
  function puntNoem() {
    if (!punt || rijdtNu()) return;
    var naam = S.schoonNaam($('#puntNaam').value); if (!naam) { puntVeld(false); return; }
    var l = mijnPlekken().filter(function (x) { return x.naam !== punt.naam; });
    if (l.some(function (x) { return x.naam === naam; })) naam = puntNaam(l, naam + ' ', 2);   // nooit een andere plek overschrijven
    punt.naam = naam;
    bewaarJson(PLEK_SLEUTEL, S.erbij(l, punt, 'naam', S.MAX.plekken));
    puntVeld(false); $('#padZin').textContent = 'Bewaard als ' + naam + '. Je vindt hem bij Bewaard.';
  }
  // Uit "Bewaard": ga er nu heen.
  function heenKan() { return V.mag(voertuigNu, 'vannaar') || voertuigNu === 'trekker' || voertuigNu === 'scooter'; }
  function plekHeen(naam) {
    var p = mijnPlekken().filter(function (q) { return q.naam === naam; })[0]; if (!p || !heenKan()) return;
    $('#bewaard').hidden = true; KREEG = { naam: p.naam, lat: p.lat, lon: p.lon }; kreegZet();
  }
  function padDichtdoen() { $('#padKeuze').hidden = true; $('#ritMeer').classList.remove('padOpen'); }
  function padBewaar(ids, wat) { ids.forEach(function (id) { eigenPaden[R.sleutelVan(RIT.wijzer.net.bron, id)] = wat; }); bewaarPaden(); }
  function padMooi() {
    if (!padKan()) return;
    padBewaar(R.zelfdePad(RIT.wijzer.net, RIT.benen, RIT.voortgang, 250), 'mooi');
    $('#padZin').textContent = 'Bewaard. De volgende keer kies ik dit pad eerder.';
  }
  function padDicht() {
    if (!padKan()) return;
    var n = R.omDicht(window.Trekkerroute, RIT.wijzer, RIT, RIT.voortgang, RIT.stops.filter(function (s) { return !RIT.gehad[s.id]; }));
    if (n.id != null) padBewaar([n.id], 'dicht');
    if (n.geweigerd) { var mis = 'Ik vind hier geen andere weg. Loop terug zoals je kwam.'; $('#padZin').textContent = mis; zegAfslag(mis); return; }
    var weg = RIT.stops.filter(function (s) { return !RIT.gehad[s.id] && !n.sm.some(function (x) { return x.id === s.id; }); });
    RIT.wijzer = n.wijzer; RIT.maat.loop = false;   // Terug brengt je naar de keuzes: de oude rondjes kennen dit nog niet
    padDichtdoen();
    if (!$('#ritMeer').hidden) meerWissel();
    zegAfslag(n.opHet ? 'Keer om. Ik heb een andere weg gezocht.' : 'Ik heb een andere weg gezocht.');
    nieuweLijn(n, 'Een andere weg. Dit stuk kies ik niet meer.', weg);
    if (RIT.hier) ritPlek({ lat: RIT.hier.lat, lon: RIT.hier.lon });   // meteen kijken waar je op de nieuwe lijn bent
  }
  // 678/603: de trekker en de scooter. Wat jij meldt gaat voor: dat wegvak kiest de app niet meer, en hij zoekt meteen een andere weg. Het blijft op je
  // toestel en verloopt vanzelf. Alleen als je op de route bent: anders weten we niet welke weg je bedoelt.
  var WEGEN_SLEUTEL = 'lrnieuw_wegen', eigenWegen = window.LRTrekker.schoonWegen(leesJson(WEGEN_SLEUTEL), Date.now());
  function bewaarWegen() { try { localStorage.setItem(WEGEN_SLEUTEL, JSON.stringify(eigenWegen)); } catch (e) { /* dan geldt het tot je de pagina sluit */ } }
  function wegKan() { return !!(RIT && RIT.loopt && RIT.trekker && RIT.net && RIT.net.randen.id && RIT.hier); }
  function wegMeld(wat) {
    if (!wegKan()) return;
    if (RIT.af && RIT.af.af) { $('#padZin').textContent = 'Dat kan alleen op de route. Rijd eerst naar de lijn.'; return; }
    var nu = Date.now(), bij = TR.wegBij(window.Trekkerroute, RIT.net, RIT.trekker, RIT.voortgang), m = bij && TR.wegMelding(window.Trekkerroute, wat, RIT.trekker.soort, bij.id, nu);
    if (!m) return;
    eigenWegen = TR.schoonWegen(eigenWegen.filter(function (x) { return x.wvk !== m.wvk; }).concat([m]), nu); bewaarWegen();
    var n = TR.andersom(window.Trekkerroute, RIT.net, RIT.trekker, bij, RIT.hier, RIT.voortgang), vol = RIT.netVol && TR.zonderWegen(RIT.netVol, [{ wvk: bij.id }]);
    if (n.geweigerd && vol) { n = TR.andersom(window.Trekkerroute, RIT.netVol, RIT.trekker, bij, RIT.hier, RIT.voortgang); vol = null; }
    if (n.geweigerd) {
      var mis = n.alleenMetOnzeker ? 'Zonder onzekere wegen is er hier geen andere weg.' : 'Ik vind hier geen andere weg. Keer om en kijk op de kaart.';
      $('#padZin').textContent = mis; zeg(mis, 'afslag'); return;
    }
    RIT.net = n.net; RIT.netVol = vol || null; padDichtdoen(); if (!$('#ritMeer').hidden) meerWissel();
    trekkerNieuw(n);
    zeg(n.keer ? 'Keer om. Ik heb een andere weg gezocht.' : 'Ik heb een andere weg gezocht.', 'afslag');
    if (RIT.hier) ritPlek({ lat: RIT.hier.lat, lon: RIT.hier.lon });   // meteen kijken waar je op de nieuwe lijn bent
  }
  // 678/633: "Hier mag ik juist wel" wordt alleen bewaard. Een melding maakt de route nooit ruimer.
  var WEL_SLEUTEL = 'lrnieuw_welmag', WEL_ZIN = 'Bewaard op je telefoon. De route verandert niet.';
  function welLijst() { return window.LRKiezen.schoonWel(leesJson(WEL_SLEUTEL), Date.now()); }
  function wegWel() {
    if (!wegKan()) return;
    if (RIT.af && RIT.af.af) { $('#padZin').textContent = 'Dat kan alleen op de route. Rijd eerst naar de lijn.'; return; }
    var bij = TR.wegBij(window.Trekkerroute, RIT.net, RIT.trekker, RIT.voortgang); if (!bij) return;
    var goed = bewaarJson(WEL_SLEUTEL, window.LRKiezen.welErbij(welLijst(), bij.id, Date.now()));
    $('#padZin').textContent = goed ? WEL_ZIN : 'Bewaren lukte niet in deze browser.';
  }
  function padStand() {
    var l = Object.keys(eigenPaden), mooi = l.filter(function (k) { return eigenPaden[k] === 'mooi'; }).length, dicht = l.length - mooi;
    eigenWegen = TR.schoonWegen(eigenWegen, Date.now());
    var wel = welLijst().length;
    $('#padVak').hidden = !l.length && !eigenWegen.length && !wel;
    $('#welStand').textContent = wel ? (wel === 1 ? 'Bij 1 weg zei je: hier mag ik juist wel.' : 'Bij ' + wel + ' wegen zei je: hier mag ik juist wel.') : '';
    $('#welStand').hidden = !wel;
    $('#wegStand').textContent = eigenWegen.length ? (eigenWegen.length === 1 ? 'Bij 1 weg kon of mocht je niet door met de trekker of scooter.' : 'Bij ' + eigenWegen.length + ' wegen kon of mocht je niet door met de trekker of scooter.') : '';
    $('#wegStand').hidden = !eigenWegen.length;
    $('#padStand').textContent = (mooi ? mooi + (mooi === 1 ? ' stuk pad vind je mooi.' : ' stukken pad vind je mooi.') : '') + (mooi && dicht ? ' ' : '') + (dicht ? 'Bij ' + dicht + (dicht === 1 ? ' stuk' : ' stukken') + ' kon je niet door.' : '');
  }
  function padWis() { eigenPaden = {}; bewaarPaden(); eigenWegen = []; bewaarWegen(); bewaarJson(WEL_SLEUTEL, []); $('#padVak').hidden = true; }
  function maatLijst() {
    var ol = $('#ritPlekken');
    ol.replaceChildren.apply(ol, eigenStops().map(function (s) {
      var li = el('li', null, { 'data-plek': s.id });
      li.appendChild(el('b', schermNaam(s)));
      li.appendChild(el('span', s.tussen ? (s.adres || 'een plek die je zelf koos') : s.eigen ? 'een punt dat je zelf koos' : s.plaats ? 'een plaats op je weg' : hoorbaar(s) ? 'verhaal met bron' : s.verhalen.length ? 'alleen de naam, jij meldde een fout in het verhaal'
        : 'alleen de naam, het verhaal wacht op een bron', { class: 'klein' }));
      if (naast(s, RIT.lijn, RIT.cum)) li.appendChild(el('span', NAAST_ZIN, { class: 'klein naastZin' }));
      return li;
    }));
  }
  // ---- Het voertuig is de eerste vraag (678/561). De keuze blijft op dit toestel bewaard; bovenaan staat altijd welk
  // voertuig het is, met de knop Wissel. De tabel in voertuig.js zegt wat er bij welk voertuig hoort: dit stuk tekent
  // alleen wat daar staat. De trekkerrijder krijgt geen verhalen, wel grote knoppen.
  var VOERTUIG_SLEUTEL = 'lrnieuw_voertuig', INGANG_OUD = 'lrnieuw_ingang', TR = window.LRTrekker, trNetKlaar = null, trNetGroot = false;
  var EIGEN_PLEK = '__plek';   // de keuze in de lijst voor een plek die je zocht
  var tr = { van: 'stavoren', naar: '', vanPlek: null, naarPlek: null, terug: false, breedte: TR.STANDAARD.breedte, hoogte: TR.STANDAARD.hoogte, lengte: TR.STANDAARD.lengte, gewicht: TR.STANDAARD.gewicht, kenteken: false, onzeker: false, soort: 'trekker', scooter: 'snorfiets', aanhanger: 'geen', ontheffing: false, lading: null, combi: '', combis: {} };
  var TREKKER_SLEUTEL = 'lrnieuw_trekker', VORIG_SLEUTEL = 'lrnieuw_vorige';
  if (leesJson(TREKKER_SLEUTEL)) Object.assign(tr, TR.schoonTrekker(leesJson(TREKKER_SLEUTEL)));
  var SCOOTER_SLEUTEL = 'lrnieuw_scooter';
  try { if (TR.scooter(localStorage.getItem(SCOOTER_SLEUTEL))) tr.scooter = localStorage.getItem(SCOOTER_SLEUTEL); } catch (e) { /* dan de snorfiets */ }
  var SCHERMEN = ['#kies', '#start', '#trekker', '#vel', '#maat', '#rit', '#wijs', '#tussen', '#soorten', '#anders', '#instel', '#rondjes', '#bewaard', '#deel', '#speur', '#tocht', '#maker', '#krijg', '#veer', '#hier', '#hulp', '#ov', '#camera', '#duim', '#klaar', '#overGids'];
  // 678/690: na een nieuw scherm stond de aandacht (toetsenbord en schermlezer) nog op het oude, weg scherm. Nu gaat hij naar de kop van het nieuwe. Niet bij
  // het openen van de app, niet als je al iets op dat scherm hebt aangewezen en niet uit een vraagvenster.
  var AANGERAAKT = false, FOCUS_SCHERM = '';
  ['pointerdown', 'keydown', 'click'].forEach(function (n) { document.addEventListener(n, function () { AANGERAAKT = true; }, true); });
  function zichtbaarEl(e) { return !!(e && e.getClientRects().length); }
  function schermKop() {
    var id = SCHERMEN.filter(function (q) { var e = $(q); return e && !e.hidden; })[0]; if (!id) return;
    var s = $(id), kop = id === '#start' ? $('h1') : Array.prototype.filter.call(s.querySelectorAll('h2'), zichtbaarEl)[0];
    var naam = id + '|' + (kop ? kop.textContent : ''); if (naam === FOCUS_SCHERM) return; FOCUS_SCHERM = naam;
    if (!AANGERAAKT) return;
    var a = document.activeElement;
    if (a && a !== document.body && zichtbaarEl(a) && (s.contains(a) || a.closest('[role="dialog"]'))) return;
    var doel = zichtbaarEl(kop) ? kop : s; doel.setAttribute('tabindex', '-1'); doel.focus({ preventScroll: true });
  }
  new MutationObserver(schermKop).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(schermKop).observe(document.body, { attributes: true, attributeFilter: ['class'] });   // tijdens het rijden gaat de kop van het ritscherm weg
  schermKop();
  // De plaatjes komen uit de tabel (vaste tekst van onszelf); het woord staat er altijd bij.
  function metPlaatje(e, v) { e.innerHTML = V.PLAATJE[v.id]; e.appendChild(el('span', v.woord)); return e; }
  function tekenTegels() {
    var vak = $('#tegels');
    vak.replaceChildren.apply(vak, V.tegels().map(function (v) { return metPlaatje(el('button', null, { class: 'tegel', 'data-voertuig': v.id }), v); }));
  }
  // Het startscherm zegt eerlijk hoeveel er in de proef zit, geteld uit de gegevens, met de routes van dit voertuig.
  // Lukt laden niet, dan staat er niets.
  function tekenProefZin() {
    if (voertuigNu === 'ov') { $('#proefZin').textContent = 'Dit is een proefversie: je hoort verhalen langs de lijn, waar de gids er een kent.'; $('#proefZin').hidden = false; return; }
    laad().then(function (d) {
      // 678/586: de veerpont is geen vaste route, en "Van … naar …" noemen we alleen bij een voertuig dat het heeft
      var pz = K.proefZin(d.stops, function (code) { return code !== 'VEER' && V.routeBij(voertuigNu, code); }, function (code) { var r = d.routes.filter(function (x) { return x.code === code; })[0]; return r && r.naam; });
      // 678/637: een verhaal hoor je op meer manieren dan op een vaste route; alleen noemen wat dit voertuig heeft
      var ook = V.mag(voertuigNu, 'rondje') ? ' Ook bij een rondje, bij “Van … naar …” en bij “Vertel onderweg”.' : V.mag(voertuigNu, 'vrij') ? ' Ook bij “Vertel onderweg”.' : '';
      $('#proefZin').textContent = pz.replace(' en onderweg bij “Van … naar …”', '') + ook;
      $('#proefZin').hidden = false;
    }, function () {});
  }
  function tekenStart() {
    var vak = $('#startKnoppen');
    vak.replaceChildren.apply(vak, V.keuzes(voertuigNu).map(function (k) {
      var b = el('button', k.knop, { class: k.groot ? 'groot' : 'download', 'data-knop': k.id });
      if (k.onder) b.appendChild(el('span', k.onder, { class: 'onder' }));
      return b;
    }));
    // 678/801: wie alles wil, kan dat kiezen: een rustige knop onder de tabel. Hoeveel MB rekenen we uit data.json.
    allesToon();
  }
  function toonVoertuig(id) {
    stopRit(); veerStop(); stil();
    if (WIJS.kaart) { WIJS.kaart.remove(); WIJS.kaart = null; }   // Wissel op het kaartscherm: de kaart gaat mee weg
    voertuigNu = V.voertuig(id) && V.voertuig(id).werkt ? id : '';
    SCHERMEN.forEach(function (q) { $(q).hidden = true; });
    velTerug = null; PAG = null; meld('');
    $('#balk').hidden = !voertuigNu;
    $('.proef').hidden = !!voertuigNu;   // de balk neemt die plek in; dat het een proef is staat ook op het startscherm
    if (!voertuigNu) { tekenTegels(); $('#kiesZin').textContent = ''; $('#kies').hidden = false; window.scrollTo(0, 0); return; }
    metPlaatje($('#balkVoertuig'), vNu());
    if (voertuigNu === 'trekker' || voertuigNu === 'scooter') { $('#trekker').hidden = false; tr.soort = voertuigNu; trOpen(); } else { tekenStart(); tekenProefZin(); verderToon(); $('#start').hidden = false; }
    voorlaad();
    window.scrollTo(0, 0);
  }
  // Onderweg (het ritscherm staat open) telt de ruimte: de opmaak laat dan Wissel weg. Een plek die het
  // ritscherm opent of sluit hoeft hier niets voor te doen.
  // 678/573: loopt de rit, dan blijft Wissel ook weg op het scherm Tussenstop en bij Instellingen: een tik zou de rit stoppen.
  // `rijdt` = de rit loopt EN staat op het scherm: dan is het hele scherm voor de afslag en de kaart.
  // 678/624: over deze gids: de vaste pagina's van de gewone site, en van wie de gegevens zijn. Terug brengt je naar waar je was.
  var OVER = { terug: '#start' };
  function overGids() {
    OVER.terug = SCHERMEN.filter(function (q) { return q !== '#overGids' && !$(q).hidden; })[0] || OVER.terug;
    SCHERMEN.forEach(function (q) { $(q).hidden = q !== '#overGids'; }); window.scrollTo(0, 0); terugVast();
  }
  function overTerug() { $('#overGids').hidden = true; $(OVER.terug).hidden = false; window.scrollTo(0, 0); }
  function rijdtToon() {
    var loopt = !!(RIT && RIT.loopt), open = !$('#rit').hidden;
    document.body.classList.toggle('onderweg', open || loopt || VEER.loopt || !$('#anders').hidden);
    document.body.classList.toggle('rijdt', open && loopt);
  }
  new MutationObserver(rijdtToon).observe($('#rit'), { attributes: true, attributeFilter: ['hidden'] });
  // het vak van de kaart verandert van maat (de afslag verschijnt, het scherm draait): de kaart past zich aan en jij blijft in beeld
  if (window.ResizeObserver) new ResizeObserver(function () {
    if (!RIT || !RIT.kaart || !$('#kaart').clientHeight) return;
    if (RIT.gedraaid) { kaartStand(); return; }
    RIT.kaart.invalidateSize(false);
    if (RIT.loopt && RIT.plek && RIT.volg) RIT.kaart.setView([RIT.plek.lat, RIT.plek.lon], RIT.kaart.getZoom(), { animate: false });
  }).observe($('#kaart'));
  function kiesVoertuig(id) { try { localStorage.setItem(VOERTUIG_SLEUTEL, id); } catch (e) { /* dan geldt het tot je de pagina sluit */ } toonVoertuig(id); kreegZet(); }
  // Wissel: terug naar de tegels. De oude keuze blijft bewaard tot je een nieuwe tegel tikt.
  function wissel() { TERUG.oud = voertuigNu; toonVoertuig(''); }
  function trMeld(t) { uitlegWeg(); $('#trMelding').textContent = t; }
  function maatTekst(soort, w) {
    if (soort === 'gewicht') return w ? w + ' ton' : 'Weet ik niet';
    return String(w).replace('.', ',') + ' meter';
  }
  function trTeken() {
    document.querySelectorAll('[data-trkeuze]').forEach(function (b) { b.setAttribute('aria-pressed', tr[b.dataset.trkeuze] ? 'true' : 'false'); });
    document.querySelectorAll('[data-kent]').forEach(function (b) { b.setAttribute('aria-pressed', String(!tr.kenteken && !!tr.kentekenWeet === (b.dataset.kent === 'weet'))); });
    $('#trKentZin').hidden = !(tr.kentekenWeet && !tr.kenteken);
    if ($('#trCombi').options.length) trVelden();
    trMaatZin();
  }
  // 678/574: de maten staan ingeklapt; wat er nu geldt lees je zonder te tikken
  function trMaatZin() {
    var m = function (n) { return String(n).replace('.', ','); };
    var voor = (tr.combi ? TR.combi(tr.combi).naam + '. ' : '') + (tr.breedte > 3 && tr.ontheffing ? 'Met ontheffing. ' : '');
    $('#trMaatZin').textContent = voor + [m(tr.breedte) + ' m breed', m(tr.hoogte) + ' m hoog', m(tr.lengte) + ' m lang', tr.gewicht ? m(tr.gewicht) + ' ton' : '', tr.kenteken && tr.aanhanger !== 'wit' ? '40 km per uur' : '25 km per uur', tr.onzeker ? 'ook onzekere wegen' : ''].filter(Boolean).join(', ');
  }
  // 678/583: hetzelfde scherm voor de scooter. Daar geen maten, wel de vraag waarmee je rijdt.
  function trSoort() {
    var sc = tr.soort === 'scooter';
    $('#trKop').textContent = sc ? 'Scooterroute' : 'Trekkerroute'; $('#trMaten').hidden = sc; $('#trScooter').hidden = !sc;
    $('#trMaakKnop').textContent = sc ? 'Maak mijn scooterroute' : 'Maak mijn trekkerroute';
    uitlegMaten();
    if (sc) $('#trScooterKeuze').replaceChildren.apply($('#trScooterKeuze'), TR.SCOOTERS.map(function (x) { var b = el('button', x.woord, { 'data-scooter': x.id, 'aria-pressed': tr.scooter === x.id ? 'true' : 'false' }); b.appendChild(el('small', x.onder)); return b; }));
  }
  function scooterKies(id) { if (!TR.scooter(id)) return; tr.scooter = id; try { localStorage.setItem(SCOOTER_SLEUTEL, id); } catch (e) { /* dan geldt het tot je sluit */ } trSoort(); trMeld(''); }
  // 678/584: jouw trekker blijft op het toestel staan. Lading en "Ook onzekere wegen" niet: die gelden voor een rit.
  function trBewaar() { bewaarJson(TREKKER_SLEUTEL, TR.schoonTrekker(tr)); }
  function trVelden() {   // de lijsten laten zien wat er nu geldt; een maat die er niet in staat komt erbij
    document.querySelectorAll('[data-trmaat]').forEach(function (sel) {
      var soort = sel.dataset.trmaat, w = tr[soort];
      if (!Array.prototype.some.call(sel.options, function (o) { return Number(o.value) === w; })) {
        var na = Array.prototype.filter.call(sel.options, function (o) { return Number(o.value) > w; })[0] || null;
        sel.insertBefore(el('option', maatTekst(soort, w), { value: String(w) }), na);
      }
      sel.value = String(w);
    });
    $('#trCombi').value = tr.combi; $('#trAanhanger').value = tr.aanhanger; $('#trAanhangerVak').hidden = !tr.kenteken;
    var breed = tr.breedte > window.Trekkerroute.MATEN.breedte; $('#trBreedVak').hidden = !breed; if (!breed) tr.lading = null;
    document.querySelectorAll('[data-lading]').forEach(function (b) { b.setAttribute('aria-pressed', tr.lading !== null && String(tr.lading) === b.dataset.lading ? 'true' : 'false'); });
  }
  function trMaatVan(soort, w) {   // een eigen getal hoort bij het gekozen voorbeeld
    tr[soort] = w;
    if (tr.combi && TR.COMBI_VELDEN.indexOf(soort) >= 0) { tr.combis[tr.combi] = tr.combis[tr.combi] || {}; tr.combis[tr.combi][soort] = w; }
    trBewaar(); trTeken(); trMeld('');
  }
  function trCombiKies(id) { tr.combi = TR.combi(id) ? id : ''; if (tr.combi) Object.assign(tr, TR.combiMaten(id, tr.combis[id])); trBewaar(); trTeken(); trMeld(''); }
  // Zelfde als vorige keer: een tik en de route staat er. Begon je toen waar je was, dan vragen we je plek opnieuw.
  function vorige() { var v = (leesJson(VORIG_SLEUTEL) || {})[tr.soort], goed = v && S.schoonPlekken([v.van, v.naar]).length === 2; return goed ? v : null; }
  function vorigeToon() { var v = vorige(), b = $('#trVorige'); b.hidden = !v; if (v) b.replaceChildren('Zelfde als vorige keer', el('span', (v.hier ? 'Hier' : v.van.naam) + ' naar ' + v.naar.naam + (v.terug ? ' en terug' : ''), { class: 'onder' })); }
  function vorigeBewaar() {
    var u = RIT.trekker, n = RIT.trNamen; if (!n || n.naar.naam === BEGIN_NAAM) return;   // terug naar het begin is geen nieuwe "vorige keer"
    var x = leesJson(VORIG_SLEUTEL) || {}, m = TR.schoonTrekker(tr); delete m.combis;
    x[u.soort === 'trekker' ? 'trekker' : 'scooter'] = { van: n.van.naam === LAATSTE_NAAM ? { naam: HIER_NAAM, lat: 52.88, lon: 5.36 } : { naam: n.van.naam, lat: n.van.lat, lon: n.van.lon }, naar: { naam: n.naar.naam, lat: n.naar.lat, lon: n.naar.lon }, hier: [HIER_NAAM, LAATSTE_NAAM].indexOf(n.van.naam) >= 0, terug: u.terug, scooter: u.soort === 'trekker' ? '' : u.soort, trekker: u.soort === 'trekker' ? m : null };
    bewaarJson(VORIG_SLEUTEL, x);
  }
  function trVorige() {
    var v = vorige(); if (!v) return;
    if (v.trekker) { var eigen = tr.combis; delete tr.kentekenWeet; Object.assign(tr, TR.schoonTrekker(v.trekker)); tr.combis = eigen; trBewaar(); }
    if (TR.scooter(v.scooter)) scooterKies(v.scooter);
    tr.terug = !!v.terug; tr.onzeker = false; trTeken(); trEigen('naar', v.naar);
    if (!v.hier) { trEigen('van', v.van); trMaak(); return; }
    plekHier($('#trVanUit'), function (p) { trEigen('van', p); trMaak(); });
  }
  // Een perceel of een andere plek een eigen naam geven: daarna staat hij bovenaan in de lijst, bij alle voertuigen.
  function trPlekVraag(kant) {
    var vak = $(kant === 'van' ? '#trVanPlek' : '#trNaarPlek'), p = tr[kant + 'Plek'], al = p && mijnPlekken().some(function (m) { return m.lat === p.lat && m.lon === p.lon; });
    vak.hidden = !p || al || p.naam === LAATSTE_NAAM; if (vak.hidden) return;
    var i = el('input', null, { type: 'text', maxlength: '60', autocomplete: 'off', 'aria-label': 'Naam voor deze plek', placeholder: 'Naam, bijvoorbeeld: land bij de vaart' });
    if ([HIER_NAAM, KAART_NAAM].indexOf(p.naam) < 0) i.value = p.naam.slice(0, 60);   // hij had al een naam (een adres, of uit een link)
    vak.replaceChildren(el('span', 'Deze plek bewaren?'), i, el('button', 'Bewaar', { type: 'button', 'data-trplek': kant }));
  }
  function trPlekBewaar(kant) {
    var vak = $(kant === 'van' ? '#trVanPlek' : '#trNaarPlek'), p = tr[kant + 'Plek'], naam = S.schoonNaam(vak.querySelector('input').value); if (!p) return;
    if (!naam) { vak.querySelector('span').textContent = 'Typ eerst een naam.'; return; }
    var goed = bewaarJson(PLEK_SLEUTEL, S.erbij(mijnPlekken(), { naam: naam, lat: p.lat, lon: p.lon }, 'naam', S.MAX.plekken));
    vulMijn(); trEigen(kant, { naam: naam, lat: p.lat, lon: p.lon });
    vak.replaceChildren(el('span', goed ? 'Bewaard. Hij staat voortaan bovenaan in de lijst.' : 'Bewaren lukte niet in deze browser.')); vak.hidden = false;
  }
  function trKeuze() { return tr.soort === 'scooter' ? { soort: tr.scooter } : { breedte: tr.breedte, hoogte: tr.hoogte, lengte: tr.lengte, gewicht: tr.gewicht, kenteken: tr.kenteken, onzeker: tr.onzeker, aanhanger: tr.aanhanger, ontheffing: tr.ontheffing, lading: tr.lading }; }
  function trOpen() { ZOEKNR++;
    trSoort(); trMeld(''); vorigeToon(); verderToon();
    if (!$('#trCombi').options.length) {
      $('#trCombi').appendChild(el('option', 'Ik kies zelf de maten', { value: '' })); TR.COMBIS.forEach(function (c) { $('#trCombi').appendChild(el('option', c.naam, { value: c.id })); });
      [['geen', 'Geen aanhanger'], ['geel', 'Eigen gele plaat'], ['wit', 'Witte plaat (dan overal 25)']].forEach(function (x) { $('#trAanhanger').appendChild(el('option', x[1], { value: x[0] })); });
      $('#trCombi').addEventListener('change', function () { trCombiKies(this.value); }); $('#trAanhanger').addEventListener('change', function () { trMaatVan('aanhanger', this.value); });
    }
    document.querySelectorAll('[data-trmaat]').forEach(function (sel) {
      var soort = sel.dataset.trmaat;
      if (sel.options.length) return;
      TR.KEUZES[soort].forEach(function (w) { sel.appendChild(el('option', maatTekst(soort, w), { value: String(w) })); });
      sel.addEventListener('change', function () { trMaatVan(soort, Number(sel.value)); });
    });
    trTeken();
    laad().then(function (d) {
      var pl = d.plaatsen.slice().sort(function (a, b) { return a.naam.localeCompare(b.naam, 'nl'); });
      [['#trVan', 'van', ''], ['#trNaar', 'naar', 'Kies een plaats']].forEach(function (x) {
        var sel = $(x[0]);
        if (sel.options.length) return;
        if (x[2]) sel.appendChild(el('option', x[2], { value: '' }));
        pl.forEach(function (p) { sel.appendChild(el('option', p.naam, { value: p.slug })); });
        sel.value = tr[x[1]];
        sel.addEventListener('change', function () {
          var mijn = /^__m(\d+)$/.exec(sel.value); trMeld('');
          if (mijn) { trEigen(x[1], sel.mijn[Number(mijn[1])]); return; }
          tr[x[1]] = sel.value;
          if (sel.value !== EIGEN_PLEK) { trEigen(x[1], null); if (x[1] === 'van') $('#trVanUit').textContent = ''; }   // de zin over je eigen plek geldt niet meer
        });
      });
      vulMijn();
    }, function () { trMeld('De plaatsen zijn nu niet te laden.'); });
  }
  // 678/556: heel Friesland. Hetzelfde bestand als de gewone trekkerroute (ingepakt, 2 MB), pas opgehaald bij de eerste
  // route. Lukt dat niet (geen bereik, een oude browser), dan het kleine net van Stavoren tot Sneek: dat zit ook in
  // "Download voor onderweg". Welk net het is, staat op het scherm.
  var NET_GROOT_ZIN = 'Wegennet: heel Friesland.', NET_KLEIN_ZIN = 'Het wegennet van heel Friesland was niet te laden. Ik reken met het net van Stavoren tot Sneek.';
  var grootNet = null, grootBezig = null;
  function groteNet() {
    if (grootNet) return Promise.resolve(grootNet);
    // 678/632: eerst als kolommen met getallen (dat hoeft de telefoon niet te lezen), lukt dat niet dan hetzelfde net als tekst. Vraagt iemand het twee keer
    // tegelijk, dan halen we het een keer.
    return grootBezig || (grootBezig = gepakt(LRRij.HEEL, function (r) { return r.arrayBuffer(); }).then(function (buf) { var x = LRRij.leesHeel(buf); return M.kenVinger(x.net, x.vinger); })
      .catch(function () { return gepakt('net-fryslan.json.gz', function (r) { return r.json(); }); })
      .then(metKringen).then(function (net) { grootNet = net; grootBezig = null; return net; }, function (e) { grootBezig = null; throw e; }));
  }
  // Een ingepakt bestand, uitgepakt; `maak` haalt eruit wat je nodig hebt. Soms pakte de server het al uit.
  function gepakt(pad, maak) {
    return lever(pad).then(function (r) { if (!r.ok) throw new Error('net'); return r.arrayBuffer(); }).then(function (buf) {
      var b = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
      if (b[0] !== 0x1f || b[1] !== 0x8b) return maak(new Response(buf));
      if (typeof DecompressionStream !== 'function') throw new Error('uitpakken');
      return maak(new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))));
    });
  }
  // 678/623: welke wegvakken een rotonde zijn. Lukt dat bestand niet, dan blijven het gewone afslagen.
  function metKringen(net) { if (net.randen.ro) return Promise.resolve(net); return eens('rotondes.json').then(function (l) { return A.metRotondes(net, l); }).catch(function () { return net; }); }
  function trNet() {
    if (trNetKlaar) return Promise.resolve(trNetKlaar);
    return groteNet().then(function (net) { trNetGroot = true; return net; },
      function () { return haal('net-trekker.json').then(metKringen).then(function (net) { trNetGroot = false; return net; }); })
      .then(function (net) { trNetKlaar = net; $('#trNetStand').textContent = trNetGroot ? NET_GROOT_ZIN : NET_KLEIN_ZIN; netMatenToon(net); return net; });
  }
  // 678/625: welke maten het wegennet kent en van welke maand het is
  $('#trUitleg').addEventListener('toggle', function () {
    if (this.open && tr.soort !== 'scooter' && !trNetKlaar) trNet().then(uitlegMaten, function () { $('#trUitlegRegels').replaceChildren(el('p', 'Het wegennet is er nu niet.')); });
  });
  function netMatenToon(net) { var p = $('#trNetMaten'); p.textContent = TR.matenZin(window.Trekkerroute, net) + ' ' + TR.datumZin(net); p.hidden = false; uitlegMaten(); }
  // 678/633: welke maten de route echt meerekent, in gewone woorden. Ingeklapt; pas na een tik halen we het wegennet ervoor op.
  function uitlegMaten() {
    var sc = tr.soort === 'scooter';
    $('#trUitlegRegels').replaceChildren.apply($('#trUitlegRegels'), Z.matenRegels(sc || !trNetKlaar ? null : window.Trekkerroute.matenInNet(trNetKlaar), sc).map(function (z) { return el('p', z); }));
  }
  // Een plek die je zocht komt als eigen keuze in de lijst te staan, zodat je altijd ziet wat er gekozen is.
  function trEigen(kant, plek) {
    var sel = $(kant === 'van' ? '#trVan' : '#trNaar'), oud = sel.querySelector('option[value="' + EIGEN_PLEK + '"]');
    if (oud) oud.remove();
    if (plek && plek.slug) { sel.value = tr[kant] = plek.slug; plek = null; }   // een plaats die al in de lijst staat
    tr[kant + 'Plek'] = plek; trPlekVraag(kant); reisVooruit();
    if (!plek) return;
    sel.appendChild(el('option', plek.naam, { value: EIGEN_PLEK }));
    sel.value = EIGEN_PLEK; tr[kant] = EIGEN_PLEK;
  }
  // Zoeken naar een plaats of adres, voor beide ingangen: alleen de zoekterm gaat naar PDOK, en pas na de tik op Zoek.
  // 678/624: eerst de lijsten die al op de telefoon staan (winkels, eetplekken, plekken met een verhaal, monumenten): daarvoor gaat er niets naar buiten. Een
  // adres of een plaats, of een naam die de lijst niet kent, zoekt PDOK. Vind je hier niet wat je zocht, dan is er de knop "Zoek ook een adres".
  var EIGEN_LIJST = null, ZOEK_SOORT = { eten: 1, supermarkt: 1, tanken: 1, fietsmaker: 1, apotheek: 1, speeltuin: 1, kringloop: 1, visstek: 1 };
  function eigenLijst() {
    var leeg = function () { return null; };
    return EIGEN_LIJST || (EIGEN_LIJST = Promise.all([soortData().catch(leeg), maatLaad().catch(leeg), streekLaad(), laagData().catch(leeg)]).then(function (d) {
      var l = [];
      [d[1], d[2]].forEach(function (x) { ((x && x.plekken) || []).forEach(function (p) { l.push({ naam: naamVan(p), soort: p.verhalen.some(function (v) { return v.status === 'goedgekeurd'; }) ? 'Plek met een verhaal' : 'Plek', lat: p.lat, lon: p.lon }); }); });
      Object.keys((d[0] && d[0].soorten) || {}).forEach(function (s) { if (ZOEK_SOORT[s]) d[0].soorten[s].forEach(function (q) { if (q[2]) l.push({ naam: q[2], soort: s === 'eten' ? 'Eetplek' : VZ.een(s).naam, lat: q[1] / 1e5, lon: q[0] / 1e5 }); }); });
      ((d[3] && d[3].monumenten) || []).forEach(function (m) { if (m[3]) l.push({ naam: m[3], soort: 'Rijksmonument', lat: m[1] / 1e5, lon: m[0] / 1e5 }); });
      l.plaatsen = ((d[0] && d[0].plaatsen) || []).map(function (q) { return { naam: q[2], lat: q[1] / 1e5, lon: q[0] / 1e5, klein: q[3] === 1 }; });
      if (!d[0] || !d[1] || !d[3]) EIGEN_LIJST = null;   // een lijst kwam niet: de volgende keer nog eens proberen
      return l;
    }));
  }
  function verTekst(m, bij) { return K.afstandTekst(m) + ' van ' + (bij.naam === KAART_NAAM ? 'waar je begint' : bij.naam === HIER_NAAM || !bij.naam ? 'waar je nu bent' : bij.naam); }
  // 678/627: EEN tabel voor alle zoekvelden: waar de lijst komt, wat er met een gekozen plek gebeurt, vanwaar we de afstand rekenen (het dichtstbij staat
  // bovenaan), en `bord`: trekker en scooter zoeken alleen plaatsen, eigen plekken en adressen. Zoeken, inspreken en de suggesties lezen deze tabel.
  // 678/633: het plaatje van het soort. Het is versiering: het woord staat er altijd bij.
  function zoekIcoon(soort) { var i = el('i', null, { class: 'zicoon', 'aria-hidden': 'true' }); i.innerHTML = soort.svg; return i; }
  // 678/633: een coordinaat is al een plek. Er gaat niets naar buiten. Geeft true als de term er een was.
  function zoekCoord(uit, kies, bij, term) {
    var p = Z.coordinaat(term); if (!p) return false;
    var nr = zoekIn.nr = (zoekIn.nr || 0) + 1;
    var toon = function (d) {
      if (nr !== zoekIn.nr) return;
      var f = TR.leesZoek({ response: { docs: [{ weergavenaam: 'punt', centroide_ll: 'POINT(' + p.lon.toFixed(6) + ' ' + p.lat.toFixed(6) + ')' }] } });
      if (!f.length || (d && d.loop && !LT.dekt(d.loop, p))) { uit.textContent = Z.BUITEN_ZIN; return; }
      var naam = Z.puntNaam(p), s = Z.soortVan({ soort: 'Coördinaat' }), b = el('button', null, { type: 'button', 'data-coord': '' });
      b.append(zoekIcoon(s), el('span', naam));
      if (bij && K.afstandM(bij, p) >= 500) b.appendChild(el('span', verTekst(K.afstandM(bij, p), bij), { class: 'klein ver' }));
      b.appendChild(el('span', s.woord, { class: 'klein ver' }));
      b.addEventListener('click', function () { uit.textContent = ''; var v = uit.id && document.getElementById(uit.id.replace('Uit', 'Zoek')); if (v) v.value = ''; kies({ naam: naam, lat: p.lat, lon: p.lon }); });
      uit.replaceChildren(b);
    };
    uit.textContent = 'Zoeken...';
    laad().then(toon, function () { toon(null); });
    return true;
  }
  var ZOEKVELD = {
    vnVanZoek: { uit: '#vnVanUit', kies: function (p) { vnEigen('van', p); maatMeld(''); }, bij: function () { return beginBij(keuze); } },
    vnNaarZoek: { uit: '#vnNaarUit', kies: function (p) { vnEigen('naar', p); maatMeld(''); }, bij: function () { return beginBij(keuze); } },
    trVanZoek: { uit: '#trVanUit', bord: true, kies: function (p) { trEigen('van', p); trMeld(''); }, bij: function () { return beginBij(tr); } },
    trNaarZoek: { uit: '#trNaarUit', bord: true, kies: function (p) { trEigen('naar', p); trMeld(''); }, bij: function () { return beginBij(tr); } },
    loopZoek: { uit: '#loopUit', kies: function (p) { loopPlekKies(p); }, bij: function () { return rondBegin(); } },
    tussenZoek: { uit: '#tussenUit', kies: function (p) { tussenKies(p); }, bij: function () { return RIT && RIT.hier ? { lat: RIT.hier.lat, lon: RIT.hier.lon } : null; } }
  };
  function zoekVeld(id) { var z = ZOEKVELD[id], veld = $('#' + id); $(z.uit).setAttribute('aria-live', 'polite'); if (z.bord) zoekAdres(veld, $(z.uit), z.kies, z.bij(), veld.value); else zoekIn(veld, $(z.uit), z.kies, z.bij()); }
  // Suggesties terwijl je typt. Alleen uit wat al bij de app hoort: plaatsen, je eigen plekken, en de namen uit de lijsten hierboven. Wat je typt gaat nergens
  // heen; naar de adressendienst gaat het pas na een tik op Zoek.
  function raadLijst(d, l) {
    var plaats = function (p) { return { naam: p.naam, soort: 'Plaats', lat: p.lat, lon: p.lon, slug: p.slug, plaats: true }; };
    return mijnPlekken().map(function (p) { return { naam: p.naam, soort: 'Eigen plek', lat: p.lat, lon: p.lon, eigen: true }; })
      .concat(laatst().map(function (p) { return { naam: p.naam, soort: 'Eerder gekozen', lat: p.lat, lon: p.lon, eigen: true }; }), d.plaatsen.map(plaats), (d.loopDorpen || []).map(plaats), (l.plaatsen || []).map(plaats), l);
  }
  function raadTik(veld) {
    if (veld.id === 'ovZoek') { ovRaad(); return; }
    var z = ZOEKVELD[veld.id]; if (!z) return;
    var uit = $(z.uit), term = veld.value, nr = zoekIn.nr = (zoekIn.nr || 0) + 1;   // wat er nog gezocht werd, komt er niet meer overheen
    var toon = function (d, l) {
      if (nr !== zoekIn.nr || veld.disabled) return;
      uit.setAttribute('aria-live', 'off');   // een schermlezer leest niet bij elke letter vijf namen voor
      uit.replaceChildren.apply(uit, LW.raad(raadLijst(d, l), (d.loopDorpen || []).concat(d.plaatsen, l.plaatsen || []), term, z.bij()).map(function (p) {
        var b = el('button', null, { type: 'button', class: 'raad' }), s = Z.soortVan(p);
        b.appendChild(zoekIcoon(s)); b.appendChild(el('span', p.naam, { 'data-eigen': '' })); b.appendChild(el('span', p.dorp ? s.woord + ' bij ' + p.dorp : s.woord, { class: 'klein' }));
        b.addEventListener('click', function () { zoekIn.nr++; uit.textContent = ''; veld.value = ''; z.kies({ naam: p.naam, lat: p.lat, lon: p.lon, slug: p.slug }); });
        return b;
      }));
      // het toetsenbord dekt de onderste helft af: staat de lijst daarachter, dan schuift het veld naar boven
      var hoog = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      if (uit.firstChild && uit.getBoundingClientRect().bottom > hoog && veld.getBoundingClientRect().top > 40) veld.scrollIntoView({ block: 'start' });
    };
    laad().then(function (d) {
      if (z.bord) { toon(d, []); return; }
      if (!raadTik.klaar) toon(d, []);   // de lange lijst wordt nog geladen: eerst de plaatsen
      return eigenLijst().then(function (l) { raadTik.klaar = true; toon(d, l); });
    }).catch(function () { /* dan zijn er geen suggesties; Zoek blijft werken */ });
  }
  function zoekIn(veld, uit, kies, bij) {
    var term = veld.value;
    if (zoekCoord(uit, kies, bij, term)) return;
    var nr = zoekIn.nr = (zoekIn.nr || 0) + 1;
    if (!TR.zoekUrl(term)) { uit.textContent = 'Typ eerst een plaats of adres.'; return; }
    uit.textContent = 'Zoeken...';
    var buiten = function () { zoekAdres(veld, uit, kies, bij, term); };
    laad().then(function (d) {
      var dorpen = (d.loopDorpen || []).concat(d.plaatsen);
      if (!LW.zoek([], dorpen, term, bij)) return null;   // een plaats of een adres: daar gaat de lijst niet over
      return eigenLijst().then(function (l) { return LW.zoek(l, dorpen.concat(l.plaatsen), term, bij); });
    }).catch(function () { return null; }).then(function (l) {
      if (nr !== zoekIn.nr) return;   // er is intussen iets anders gezocht
      if (!l || !l.length) { buiten(); return; }
      uit.replaceChildren.apply(uit, l.map(function (p) {
        var b = el('button', null, { type: 'button', 'data-eigenplek': '' }), s = Z.soortVan(p);
        b.appendChild(zoekIcoon(s)); b.appendChild(el('span', p.naam, { 'data-eigen': '' })); b.appendChild(el('span', p.dorp ? s.woord + ' bij ' + p.dorp : s.woord, { class: 'klein ver' }));
        if (p.ver >= 500) b.appendChild(el('span', verTekst(p.ver, bij), { class: 'klein ver' }));
        b.addEventListener('click', function () { uit.textContent = ''; veld.value = ''; kies({ naam: p.naam, lat: p.lat, lon: p.lon }); });
        return b;
      }));
      var meer = el('button', 'Zoek ook een adres', { type: 'button', class: 'zoekMeer' }); meer.addEventListener('click', buiten);
      if (l[0].vooraan) uit.appendChild(meer); else uit.insertBefore(meer, uit.firstChild);   // het woord staat niet vooraan in de naam: misschien zocht je een plaats
      uit.appendChild(el('p', 'Namen: © OpenStreetMap-bijdragers, RCE', { class: 'klein' }));
    });
  }
  function zoekAdres(veld, uit, kies, bij, term) {
    if (zoekCoord(uit, kies, bij, term)) return;
    var url = TR.zoekUrl(term), nr = zoekIn.nr = (zoekIn.nr || 0) + 1; uit.textContent = '';
    if (!url) { uit.textContent = 'Typ eerst een plaats of adres.'; return; }
    uit.textContent = 'Zoeken...';
    var bereik = true;   // 678/633: kwam er geen antwoord, dan is dat iets anders dan een antwoord met een fout
    fetch(url).then(function (r) { if (!r.ok) throw new Error('zoek'); return r.json(); }, function (e) { bereik = false; throw e; }).then(function (j) {
      if (nr !== zoekIn.nr) return;
      var hulp = Z.kijk(j, term), lijst = TR.leesZoek({ response: { docs: hulp.docs } }, term, bij);
      uit.textContent = '';
      if (!lijst.length) { uit.textContent = hulp.docs.length || !hulp.zin ? 'Niets gevonden in Friesland. Typ ook de plaats erbij, of een andere naam.' : hulp.zin; return; }
      if (hulp.zin) uit.appendChild(el('p', hulp.zin, { class: 'zoekZin' }));
      lijst.forEach(function (p) {
        var s = Z.soortVan({ naam: p.naam }), b = el('button', null, { type: 'button' });
        b.append(zoekIcoon(s), document.createTextNode(p.naam));
        if (p.ver >= 500) b.appendChild(el('span', verTekst(p.ver, bij), { class: 'klein ver' }));
        b.appendChild(el('span', s.woord, { class: 'klein ver' }));
        b.addEventListener('click', function () { uit.textContent = ''; veld.value = ''; kies({ naam: p.naam, lat: p.lat, lon: p.lon }); });
        uit.appendChild(b);
      });
    }).catch(function () { if (nr === zoekIn.nr) uit.textContent = bereik ? 'Zoeken lukte niet. Kies een plaats uit de lijst.' : Z.GEEN_BEREIK_ZIN; });
  }
  // waar je begint: daar rekenen we de afstand bij een zoekresultaat vandaan
  function beginBij(k) { return k.vanPlek || (data ? teKiezen(data) : []).filter(function (q) { return q.slug === k.van; })[0] || null; }
  // 678/567: hetzelfde bij "Van ... naar ..." voor lopen, fiets en auto.
  function vnEigen(kant, plek) {
    var sel = $(kant === 'van' ? '#vnVan' : '#vnNaar'), oud = sel.querySelector('option[value="' + EIGEN_PLEK + '"]');
    if (oud) oud.remove();
    if (plek && plek.slug) { sel.value = keuze[kant] = plek.slug; plek = null; }   // een plaats die al in de lijst staat
    keuze[kant + 'Plek'] = plek; plekVraag(kant); reisVooruit();
    if (!plek) return;
    sel.appendChild(el('option', plek.naam, { value: EIGEN_PLEK }));
    sel.value = EIGEN_PLEK; keuze[kant] = EIGEN_PLEK;
  }
  // 678/568: een plek aanwijzen op de kaart, als doel of als punt waar je langs wilt (hoogstens M.VIA_MAX). De kaart komt pas
  // als je erom vraagt. Wat je aanwijst blijft op de telefoon.
  var WIJS = { kaart: null, punt: null, stip: null, tr: false }, WIJS_LEEG = 'Nog geen plek gekozen. Tik op de kaart.', WIJS_GEKOZEN = 'Plek gekozen. Kies hieronder wat het is.';
  var KAART_NAAM = 'Punt op de kaart';
  // 678/627: hetzelfde scherm voor een rondje: daar is er geen doel, wel een begin en hoogstens drie punten waar je langs wilt.
  function wijsRond() { return !WIJS.tr && keuze.vorm === 'rondje'; }
  function viaNu() { return wijsRond() ? keuze.rondVia : keuze.via; }
  function rondBegin() { return (keuze.start === 'plek' ? keuze.loopPlek : keuze.start === 'hier' ? keuze.plek : null) || ((data && data.plaatsen) || []).filter(function (q) { return q.slug === 'stavoren'; })[0] || null; }
  function wijsStand() {
    var vol = viaNu().length >= M.VIA_MAX;
    $('[data-knop="wijsDoel"]').hidden = wijsRond(); $('#wijsKnoppen').classList.toggle('rond', wijsRond());
    $('#wijsStand').textContent = !WIJS.punt ? WIJS_LEEG : WIJS_GEKOZEN + (vol ? ' Langs meer dan ' + M.VIA_MAX + ' punten kan niet.' : '');
    $('[data-knop="wijsVia"]').hidden = WIJS.tr; $('[data-knop="wijsBegin"]').disabled = !WIJS.punt;
    $('[data-knop="wijsDoel"]').disabled = !WIJS.punt; $('[data-knop="wijsVia"]').disabled = !WIJS.punt || vol;
  }
  function trKaart() { vnKaart(true); }
  function wijsMeld(z) { if (WIJS.tr) trMeld(z); else maatMeld(z); }
  function vnKaart(voorTrekker) {
    WIJS.tr = voorTrekker === true;
    if (!window.L) { wijsMeld('De kaart is nu niet te laden. Zoek een plaats of adres.'); return; }
    wijsMeld(''); $(WIJS.tr ? '#trekker' : '#maat').hidden = true; $('#wijs').hidden = false; window.scrollTo(0, 0);
    WIJS.punt = null; wijsStand();
    laad().then(function (d) {
      var L = window.L, bk = WIJS.tr ? tr : keuze, begin = (wijsRond() && rondBegin()) || bk.vanPlek || teKiezen(d).filter(function (q) { return q.slug === bk.van; })[0] || d.plaatsen[0];
      if (WIJS.kaart) WIJS.kaart.remove();
      var k = L.map('wijsKaart', { zoomSnap: 0.5 });
      kaartGrond(k, '© OpenStreetMap-bijdragers'); laagOp(k);
      k.attributionControl.setPrefix(false);
      k.setView([begin.lat, begin.lon], wijsRond() && keuze.vervoer === 'wandelen' ? 14 : 12);
      L.circleMarker([begin.lat, begin.lon], { radius: 9, color: '#0B3D5C', weight: 3, fillColor: '#fff', fillOpacity: 1 }).bindTooltip('Begin').addTo(k);
      if (!WIJS.tr) viaNu().forEach(function (q, i) { L.marker([q.lat, q.lon], { icon: L.divIcon({ className: 'viaPunt', html: '<span><b>' + (i + 1) + '</b></span>', iconSize: [30, 30], iconAnchor: [15, 15] }), keyboard: false }).addTo(k); });
      k.on('click', function (e) {
        WIJS.punt = { lat: Math.round(e.latlng.lat * 1e5) / 1e5, lon: Math.round(e.latlng.lng * 1e5) / 1e5 };
        if (WIJS.stip) WIJS.stip.remove();
        WIJS.stip = L.marker([WIJS.punt.lat, WIJS.punt.lon], { icon: L.divIcon({ className: 'viaPunt nieuw', html: '<span><b>+</b></span>', iconSize: [36, 36], iconAnchor: [18, 18] }), keyboard: false }).addTo(k);
        wijsStand();
      });
      WIJS.kaart = k; WIJS.stip = null;
      k.invalidateSize(false);
    }).catch(function () { wijsTerug(); wijsMeld('De kaart is nu niet te laden. Zoek een plaats of adres.'); });
  }
  function wijsTerug() {
    if (WIJS.kaart) { WIJS.kaart.remove(); WIJS.kaart = null; }
    WIJS.punt = null; $('#wijs').hidden = true; $(WIJS.tr ? '#trekker' : '#maat').hidden = false; window.scrollTo(0, 0);
  }
  function wijsAls(kant) {
    var q = WIJS.punt; if (!q) return; wijsTerug();
    if (wijsRond()) { loopPlekKies({ naam: KAART_NAAM, lat: q.lat, lon: q.lon }); return; }
    (WIJS.tr ? trEigen : vnEigen)(kant, { naam: KAART_NAAM, lat: q.lat, lon: q.lon }); wijsMeld('');
    if (kant === 'van') $(WIJS.tr ? '#trVanUit' : '#vnVanUit').textContent = '';   // de zin over waar je nu bent geldt niet meer
  }
  function wijsDoel() { wijsAls('naar'); }
  function wijsBegin() { wijsAls('van'); }
  function wijsVia() {
    var q = WIJS.punt;
    if (!q || WIJS.tr || viaNu().length >= M.VIA_MAX) return;
    viaNu().push({ lat: q.lat, lon: q.lon }); wijsTerug(); viaLijst(); maatMeld(''); maatNuToon();
  }
  // De punten waar je langs wilt, onder Naar: elk een knop die het punt weer weghaalt (met het woord erbij, niet alleen een kruis).
  function viaLijst() {
    var vak = $(keuze.vorm === 'rondje' ? '#rondVia' : '#vnVia'); vak.textContent = '';
    viaNu().forEach(function (q, i) {
      var b = el('button', '', { type: 'button' });
      b.appendChild(el('span', 'Je gaat langs punt ' + (i + 1))); b.appendChild(el('span', 'Haal weg'));
      b.addEventListener('click', function () { viaNu().splice(i, 1); viaLijst(); maatMeld(''); maatNuToon(); });
      vak.appendChild(b);
    });
  }
  function vnHier() { plekHier($('#vnVanUit'), function (p) { vnEigen('van', p); maatMeld(''); }); }
  // 678/558: beginnen waar je nu bent. De plek wordt PAS gevraagd na de tik op de knop, en blijft op de telefoon: de route
  // rekent het toestel zelf uit, er gaat niets naar een dienst. Ligt de plek te ver van een weg, dan zegt de reis dat.
  var HIER_NAAM = 'Waar je nu bent', HIER_KLAAR = 'Je begint waar je nu bent. Je plek blijft op je telefoon.';
  function plekHier(uit, kies) {
    var mis = function (z) {
      uit.textContent = z;
      laatsteKnop(uit, function (p) { kies(p); uit.textContent = 'Je begint bij je laatste plek.'; });
    };
    if (!navigator.geolocation) { mis('Deze telefoon kan zijn plek niet doorgeven. Kies een plaats uit de lijst.'); return; }
    uitlegWeg(); uit.textContent = 'Even kijken waar je bent...';
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos && pos.coords && pos.coords.latitude, lon = pos && pos.coords && pos.coords.longitude;
      if (typeof lat !== 'number' || typeof lon !== 'number' || !isFinite(lat) || !isFinite(lon)) { mis(HIER_MIS); return; }
      onthoudPlek(lat, lon);
      kies({ naam: HIER_NAAM, lat: lat, lon: lon });
      uit.textContent = HIER_KLAAR;
    }, function (fout) { mis(HIER_MIS); plekMis(fout, uit); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }
  function trHier() { plekHier($('#trVanUit'), function (p) { trEigen('van', p); trMeld(''); }); }
  var HIER_MIS = 'Ik krijg je plek niet. Kies een plaats uit de lijst of zoek er een.';
  function trMaak() {
    if (!tr.naar) { trMeld('Kies eerst waar je heen wilt.'); return Promise.resolve(); }
    trMeld(trNetKlaar ? 'Ik zoek een weg...' : 'Ik haal het wegennet van Friesland op (2 MB) en zoek een weg...');
    var geldt = wachtMerk();
    return trReken().then(function (x) {
      if (!geldt()) return false;
      if (x.u.geweigerd) {
        if (x.u.alleenMetOnzeker || /ontheffing/.test(x.u.uitleg)) $('#trMaten').open = true;   // daar staat de schakelaar
        trMeld(x.u.alleenMetOnzeker ? 'Zonder onzekere wegen is er geen route. Zet "Ook onzekere wegen" aan als je die toch wilt, en let dan extra op de borden.' : x.u.uitleg);
        return;
      }
      trToon(x.u, x.net, x.van, x.naar, x.vraag);
      return true;
    }, function () { if (geldt()) trMeld('Het wegennet is nu niet te laden. Probeer het zo nog eens.'); });
  }
  // De route van de trekker of de scooter bij wat er nu gekozen is. 678/632: hetzelfde antwoord bewaren we tot je iets anders kiest, dan kan het vooruit.
  var TRREIS = null;   // { s: sleutel, uit: { u, net, van, naar, vraag } }
  function trSleutel() { return JSON.stringify([tr.van, tr.vanPlek, tr.naar, tr.naarPlek, tr.terug, trKeuze(), eigenWegen]); }
  function trReken() {
    return Promise.all([laad(), trNet()]).then(function (d) {
      eigenWegen = TR.schoonWegen(eigenWegen, Date.now());
      var s = trSleutel(); if (TRREIS && TRREIS.s === s && TRREIS.uit.heel === d[1]) return TRREIS.uit;
      var plaats = function (slug) { return d[0].plaatsen.filter(function (p) { return p.slug === slug; })[0]; };
      var van = tr.vanPlek || plaats(tr.van), naar = tr.naarPlek || plaats(tr.naar);
      var vraag = { van: van, naar: naar, terug: tr.terug, later: true, keuze: trKeuze() }, net = TR.zonderWegen(d[1], eigenWegen), u = TR.reis(window.Trekkerroute, net, vraag);
      // geen weg over zonder wat jij eerder meldde: dan toch met die weg, en dat zeggen we erbij
      if (u.geweigerd && net !== d[1]) { var u2 = TR.reis(window.Trekkerroute, d[1], Object.assign({}, vraag, { later: false })); if (!u2.geweigerd) { u = u2; net = d[1]; u.meldingen.splice(1, 0, 'Let op: deze route gaat over een weg waar jij eerder niet door kon.'); } }
      if (!u.geweigerd && net !== d[1] && eigenWegen.length) {   // 678/629: is de route langer door wat jij meldde, dan staat dat er meteen bij
        var u3 = TR.reis(window.Trekkerroute, d[1], vraag);
        if (!u3.geweigerd && u.meters > u3.meters + 500) u.uitleg += ' Ik rijd om een weg heen waar jij eerder niet door kon (' + M.km(u.meters - u3.meters) + ' om).';
      }
      TRREIS = { s: s, uit: { u: u, net: net, van: van, naar: naar, vraag: vraag, heel: d[1] } };
      return TRREIS.uit;
    });
  }
  function trVooruit() {   // het wegennet zodra dit scherm open is, de route zodra je een doel hebt
    trNet().then(function () { if (tr.naar && !$('#trekker').hidden) rustig(function () { if (tr.naar && !$('#trekker').hidden) trReken().catch(function () { /* dan pas na de tik */ }); }); }, function () { /* dan pas na de tik */ });
  }
  function ritBron(l) { $('#ritBron').hidden = !l.length; $('#ritBron').open = false; $('#ritBronLijst').replaceChildren.apply($('#ritBronLijst'), l.map(function (z) { return el('li', z); })); }
  // De trekkerroute op het scherm. `ander` (678/623) = dit is de andere route die je koos; `net` is dan het net zonder het middenstuk van de oude.
  function trToon(u, net, van, naar, vraag, ander) {
      trMeld(''); stopRit();
      RIT = { trekker: u, vraag: vraag, netVol: ander ? ander.netVol : null, maat: { reis: { terug: u.terug }, stukken: u.stukken }, stops: [], lijn: u.lijn, cum: u.cum, sm: [], voortgang: 0, gehad: {}, gezegd: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: {},
        af: null, afFout: '', net: net, klein: !trNetGroot, trNamen: { van: van, naar: naar } };
      [van, naar].forEach(function (p) { if (tr.vanPlek === p || tr.naarPlek === p) laatstErbij(p); });
      $('#trekker').hidden = true; $('#rit').hidden = false; window.scrollTo(0, 0);
      kopZet((u.soort === 'trekker' ? 'Trekker' : TR.scooter(u.soort).woord) + ': ' + van.naam + ' naar ' + naar.naam + (u.terug ? ' en terug' : ''));
      $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false;
      $('#ritStand').textContent = u.uitleg;
      trUitleg(u, '');
      $('#ritUitleg').hidden = false; $('#ritPlekken').hidden = true;
      ritBron(TR.bronnen(net));
      tekenKaart();
      trLater(u, '');
  }
  // 678/632: de route staat er al; de twee zinnen die elk een route extra vragen komen er in een rustig moment bij.
  function trUitleg(u, kop) { $('#ritUitleg').textContent = [kop].concat(u.meldingen, RIT.klein ? [NET_KLEIN_ZIN] : []).filter(Boolean).join('\n'); }   // elke melding op een eigen regel (stijl: pre-line)
  function trLater(u, kop) {
    if (!u.vulAan) return;
    rustig(function () {
      if (!RIT || RIT.trekker !== u || !u.vulAan) return;
      var f = u.vulAan; u.vulAan = null; u.meldingen = f(); trUitleg(u, kop);
    });
  }
  // 678/559: van de route af = vanzelf een nieuwe route vanaf waar je bent, met dezelfde maten en regels. Zonder tik: je
  // rijdt. Wanneer dat mag, zegt TR.afTel (de regel van de gewone trekkerroute). Geeft true als de rit een nieuwe lijn kreeg.
  // Er gaat niets naar buiten: het wegennet staat al op de telefoon.
  var OPNIEUW_MIS_ZIN = 'Je bent van de route af. Een nieuwe route lukt hier niet. Let op de borden.';
  function trekkerVanHier(net, plek) { return TR.vanHier(window.Trekkerroute, M, net, RIT.trekker, plek, RIT.voortgang, rijKoers()); }
  function trekkerAf(u, plek) {
    var nu = Date.now(), tel = afTel(u, plek, nu);
    RIT.af = tel.stand;
    if (!u.vanRoute) { RIT.afFout = ''; RIT.terugMis = ''; }
    if (!tel.opnieuw || !RIT.net) return false;
    var alMis = RIT.af.mis, x = trekkerVanHier(RIT.net, plek), n = x.u;
    if (n.geweigerd && RIT.netVol) { x = trekkerVanHier(RIT.netVol, plek); n = x.u; if (!n.geweigerd) RIT.netVol = null; }   // 678/623: dan mag de oude route weer
    RIT.af = TR.naPoging(RIT.af, nu, !n.geweigerd);
    if (n.geweigerd) {
      RIT.afFout = n.alleenMetOnzeker ? 'Zonder onzekere wegen is er hier geen nieuwe route.' : n.uitleg; RIT.terugMis = RIT.afFout;   // nu mag de stippellijn
      if (!alMis && RIT.opLijn) zeg(OPNIEUW_MIS_ZIN, 'afslag');   // een keer zeggen, niet elke halve minuut
      return false;
    }
    RIT.afFout = '';
    if (n.zelfde) return false;   // de weg die je al had: rijd naar de lijn
    if (x.keer && RIT.keer) return false;   // 678/629: je weet het al
    RIT.net = x.net; afZeg(nu, x.keer);
    trekkerNieuw(n); RIT.keer = x.keer;
    return true;
  }
  // 678/627: aan het eind stopt een rit met de trekker of de scooter vanzelf: je hebt je handen aan het stuur. De telefoon volgt je plek dan niet meer.
  function trekkerEr(u, plek) {
    var x = TR.erBen(RIT.erN, restM(u), plek.snelheid, u.vanRoute); RIT.erN = x.n;
    if (!x.er) return;
    if ((RIT.gezegd[RIT.trekker.aanwijzingen.length - 1] || 0) < 2) { piep(true); zeg('Je bent er.', 'afslag'); }   // een bocht vlak voor het eind nam de beurt van deze zin in
    ritAf(); if (RIT.kijk != null && navigator.geolocation) navigator.geolocation.clearWatch(RIT.kijk);
    RIT.kijk = null; RIT.er = true; onderwegStop();
    strookToon(null); $('#maxVak').hidden = true; $('#ritAan').hidden = true; $('#ritUitleg').hidden = true; $('#ritBron').hidden = true;
    $('#ritStand').classList.remove('dubbel'); $('#ritStand').textContent = 'Je bent er. De rit is gestopt. Je telefoon volgt je plek niet meer.';
    $('[data-knop="ritKlaar"]').hidden = false; window.scrollTo(0, 0);
  }
  // de rit gaat verder over een nieuwe lijn
  function trekkerNieuw(n) {
    if (RIT.kaart) RIT.kaart.remove();
    RIT.trekker = n; RIT.maat = { reis: { terug: n.terug }, stukken: n.stukken }; RIT.lijn = n.lijn; RIT.cum = n.cum;
    RIT.gemeldWeg = null; RIT.meldBeeld = null;
    RIT.voortgang = 0; RIT.goedT = 0; RIT.sprong = 0; RIT.gezegd = {}; RIT.kaart = null; RIT.ik = null; RIT.laatste = null;
    RIT.opnieuw = (RIT.opnieuw || 0) + 1;
    trUitleg(n, n.uitleg);
    tekenKaart(); trLater(n, n.uitleg);
  }
  // Onderweg: de eerstvolgende aanwijzing van de planner, groot op het scherm, en een keer gezegd als je er bijna bent.
  // 678/583: rijd je van de route af, dan kijkt de planner honderd meter vooruit langs je koers of je daar mag komen (alleen dan:
  // op de route ligt nooit een verboden stuk). Per wegvak een keer gezegd. De regels en de zin komen van de planner.
  function vooruitKijk() {
    var k = RIT.koers && RIT.koers.koers, h = RIT.hier, i = RIT.trekker.invoer;
    if (typeof k !== 'number' || !h || !RIT.net) return '';
    var x = window.Trekkerroute.verbodenVooruit(RIT.netVol || RIT.net, TR.profiel(i.keuze), h.lat, h.lon, k, 100, RIT.trekker.soort);
    if (!x) return '';
    RIT.verboden = RIT.verboden || {};
    if (!RIT.verboden[x.e]) { RIT.verboden[x.e] = 1; zeg(x.tekst, 'afslag'); }
    return ' ' + x.tekst;
  }
  // 678/627: hoe hard je hier mag, als bord op de kaart, voor de auto en de scooter (maxbord.js). Er klinkt niets. Geeft de zin "Te hard" voor het scherm, of ''.
  var MB = window.LRMaxbord;
  function maxLijst() {
    if (RIT.trekker) return RIT.trekker.grenzen;
    if (RIT.vervoer !== 'auto' || !RIT.wijzer || !RIT.benen) return [];
    if (RIT.maxVan !== RIT.benen) { RIT.maxVan = RIT.benen; RIT.maxLijst = MB.grenzen(window.Trekkerroute, RIT.wijzer.net, RIT.benen, 'auto'); }
    return RIT.maxLijst;
  }
  function maxToon(u) {
    var g = u.vanRoute ? null : MB.bij(maxLijst(), u.voortgang), b = $('#maxBord');
    $('#maxVak').hidden = !g; b.textContent = g ? String(g.kmu) : ''; $('#maxZin').hidden = !g || g.zeker;
    if (g) b.setAttribute('aria-label', g.zeker ? 'Hier hoogstens ' + g.kmu + ' km per uur' : 'Hier ongeveer ' + g.kmu + ' km per uur');
    RIT.hard = MB.teHard(RIT.hard, RIT.hier && typeof RIT.hier.snelheid === 'number' ? RIT.hier.snelheid * 3.6 : null, g);
    var hard = RIT.hard >= MB.HARD_NA; b.classList.toggle('hard', hard);
    return hard ? 'Te hard. Hoogstens ' + g.kmu + '. ' : '';
  }
  // 678/593: een melding over de weg voor je. Een tegelijk, nooit door een afslag heen, en negen tellen op het scherm. Van de route af
  // zwijgen ze: dan gaat het over een weg waar je niet rijdt.
  var MELD_BEELD_MS = 9000;
  function meldStand(u, afslagNu) {
    if (u.vanRoute || !(RIT.trekker.punten || []).length) return '';
    var ms = Math.max(RIT.trekker.kmu / 3.6, RIT.hier && RIT.hier.snelheid > 0 ? RIT.hier.snelheid : 0), nu = Date.now();
    // 678/637: een melding die door een afslag werd afgekapt komt terug, zolang je er nog niet bent (een smal stuk mag niet verloren gaan)
    var t = RIT.meldTerug; if (t && !(u.voortgang < t.punt.van)) t = RIT.meldTerug = null;
    var x = t ? { melding: { nr: t.nr, tekst: t.punt.tekst }, gehad: RIT.gemeldWeg } : TR.meldNu(RIT.trekker.punten, u.voortgang, ms, RIT.gemeldWeg); RIT.gemeldWeg = x.gehad;
    if (x.melding && !afslagNu && !klinkt() && (t || !(RIT.meldBeeld && nu < RIT.meldBeeld.tot))) {
      RIT.meldTerug = null; RIT.meldZei = { nr: x.melding.nr, tot: nu + Math.max(2000, x.melding.tekst.length * 90 / tempoNu()) };
      RIT.gemeldWeg[x.melding.nr] = 1; RIT.meldBeeld = { tekst: x.melding.tekst, tot: nu + MELD_BEELD_MS }; zeg(x.melding.tekst, 'afslag');
    }
    return RIT.meldBeeld && nu < RIT.meldBeeld.tot ? RIT.meldBeeld.tekst : '';
  }
  function meldAf() {   // er komt een afslag: klonk er nog een melding, dan onthouden we hem
    var m = RIT.meldZei; RIT.meldZei = null; if (!m || Date.now() > m.tot || !klinkt() || !magKlinken('afslag')) return;
    var p = (RIT.trekker.punten || [])[m.nr]; if (p) RIT.meldTerug = { nr: m.nr, punt: p };
  }
  function trekkerStand(u) {
    var T = window.Trekkerroute, v = TR.volgende(RIT.trekker.aanwijzingen, u.voortgang), hard = maxToon(u), ws = v ? TR.wisselZin(T, v.aanwijzing) : '';
    var keren = keerNog(u);
    // 678/629: dezelfde balk als bij de fiets en de auto zegt dat je eraf bent; deze regel zegt wat de balk niet zegt
    $('#ritStand').textContent = u.vanRoute || keren ? (RIT.afFout ? 'Een nieuwe route lukt hier niet: ' + RIT.afFout + ' ' : '') + 'Let op de borden.' + (u.vanRoute ? vooruitKijk() : '')
      : v ? hard || TR.zin(T, v.aanwijzing, v.meter) : 'Je bent bij het eind van de route.';
    // 678/573: dezelfde grote strook als bij de fiets en de auto
    $('#ritStand').classList.toggle('dubbel', !u.vanRoute && !keren && !!v && !hard);   // 678/586: de strook zegt het al groot; de schermlezer leest deze regel nog
    strookToon(u.vanRoute || keren || !v ? null : Object.assign(A.scherm({ soort: v.aanwijzing.soort, straat: v.aanwijzing.straat, pad: '' }, v.meter), v.aanwijzing.alleenTrekker ? { straat: (v.aanwijzing.straat ? v.aanwijzing.straat + '. ' : '') + 'Hier mogen auto\'s niet, trekkers wel.' } : ws ? { straat: (v.aanwijzing.straat ? v.aanwijzing.straat + '. ' : '') + ws } : {}));
    if (u.vanRoute || keren || !v) return;
    var wegMeld = function (afslagNu) { var t = meldStand(u, afslagNu); if (t && !hard) { $('#ritStand').textContent = t; $('#ritStand').classList.remove('dubbel'); } };
    // twee keer gezegd (678/573): op tweehonderd meter, en vlak voor de bocht nog een keer. Vlak na elkaar: alleen de laatste.
    var zegM = Math.max(0, v.meter - O.eerderM(VERTRAAG, RIT.hier && RIT.hier.snelheid));   // 678/634: de stem begint een moment later
    var keer = zegM <= TR.NU_OP_M ? 2 : zegM <= TR.ZEG_OP_M ? 1 : 0;
    if (keer > (RIT.gezegd[v.nr] || 0) && !nogDezelfde('t' + v.nr, zegM)) {   // 678/637: klinkt "Over 50 meter rechtsaf" nog, dan geen "Over 40 meter rechtsaf" erdoorheen
      // de eerste aanwijzing komt ACHTER de proefzin, niet erdoorheen
      var eerste = !Object.keys(RIT.gezegd).length;
      RIT.gezegd[v.nr] = keer;
      // 678/600: in een trekker en op een scooter is het lawaaiig: eerst een toontje, dan de zin. Twee tonen = nu.
      if (!eerste) piep(keer === 2);
      var tz = TR.zin(T, v.aanwijzing, zegM), dubbelop = RIT.trZei && RIT.trZei.z === tz && Date.now() - RIT.trZei.t < 8000;   // twee bochten vlak na elkaar met dezelfde zin: een keer
      RIT.trZei = { z: tz, t: Date.now() };
      meldAf(); RIT.afZei = { wat: 't' + v.nr };
      if (eerste && magKlinken('afslag') && !RIT.opnieuw) telefoonStem(tz);
      else if (!dubbelop) zegAfslag(tz);
      wegMeld(true);
    } else wegMeld(false);
  }
  // ---- BUS OF TREIN. Vier korte stappen, een vraag per scherm: waar stap je in, welke lijn, welke kant, waar stap je uit. Het
  // rekenen staat in ov.js; de haltes en lijnen (ovlijnen.json) halen we pas op als iemand hiervoor kiest. Geen vertrektijden, geen
  // omleidingen: dat zegt het scherm. Je plek vragen we pas na een tik en hij blijft op je telefoon.
  var OVK = window.LROv, ovData = null, OVS = { stap: 'halte', halte: -1, groep: null, lijn: -1, uit: -1, nr: 0, lijst: [] };
  function ovLaad() { return ovData ? Promise.resolve(ovData) : haal('ovlijnen.json').then(function (d) { return (ovData = OVK.open(d)); }); }
  function ovHalteNaam(i) { return ovData.haltes[i].naam; }
  function ovSoort(g) { return g.soort === 'trein' ? 'Trein' : 'Bus'; }
  // Een naam van een halte of een plaats blijft zoals hij is; de rest van de knop is een zin van de app.
  function ovNaam(tag, naam, attrs) { return el(tag, naam, Object.assign({ 'data-eigen': '', lang: 'nl' }, attrs || {})); }
  function ovKnop(kinderen, attrs) { var b = el('button', null, Object.assign({ class: 'download', type: 'button' }, attrs)); kinderen.forEach(function (k) { if (k) b.appendChild(k); }); return b; }
  function ovRegel(voor, naam) { var s = el('span', null, { class: 'ver' }); s.appendChild(el('span', voor)); s.appendChild(ovNaam('span', naam)); return s; }
  function ovStand(t) { uitlegWeg(); $('#ovStand').textContent = t; }
  function ovToon(stap) {
    OVS.stap = stap; OVS.nr++;
    var lijst = $('#ovLijst'), kinderen = [], kop = '', uitleg = '';
    ovStand('');
    $('#ovHalte').hidden = stap !== 'halte'; $('[data-knop="ovStart"]').hidden = stap !== 'klaar'; $('#ovEerlijk').hidden = stap !== 'halte' && stap !== 'klaar';
    if (stap === 'halte') {
      kop = 'Waar stap je in?';
      kinderen = OVS.lijst.map(function (x) {
        // welke lijnen hier stoppen: twee haltes met dezelfde naam (\u201cStation\u201d) houd je zo uit elkaar
        var l = OVK.lijnenBij(ovData, x.halte), lijnen = el('span', null, { class: 'ver' });
        l.slice(0, 4).forEach(function (g) { lijnen.appendChild(el('span', ovSoort(g) + ' ' + g.nr)); lijnen.appendChild(document.createTextNode(' \u00b7 ')); });
        if (lijnen.lastChild) lijnen.removeChild(lijnen.lastChild);
        return ovKnop([ovNaam('span', x.naam), x.meter != null ? el('span', K.afstandTekst(x.meter), { class: 'ver' }) : null, lijnen], { 'data-ovhalte': String(x.halte) });
      });
    } else if (stap === 'lijn') {
      kop = 'Welke lijn?'; uitleg = ovHalteNaam(OVS.halte);
      kinderen = OVK.lijnenBij(ovData, OVS.halte).map(function (g) {
        return ovKnop([el('span', ovSoort(g) + ' ' + g.nr), ovRegel('naar ', g.naarToe.join(' / '))], { 'data-ovlijn': g.sleutel });
      });
    } else if (stap === 'kant') {
      kop = 'Welke kant op?'; uitleg = '';
      kinderen = OVS.groep.richtingen.map(function (r) {
        return ovKnop([ovRegel('naar ', r.naar), r.langs ? ovRegel('langs ', r.langs) : null], { 'data-ovkant': String(r.lijn) });
      });
    } else if (stap === 'uit') {
      kop = 'Waar stap je uit?';
      kinderen = OVK.uitstappen(ovData, OVS.lijn, OVS.halte).map(function (u) {
        return ovKnop([ovNaam('span', u.naam), el('span', u.keer === 1 ? '1 halte verder' : u.keer + ' haltes verder', { class: 'ver' })], { 'data-ovuit': String(u.halte) });
      });
    } else {
      kop = 'Klaar om te gaan';
      var l = ovData.lijnen[OVS.lijn], aantal = OVK.uitstappen(ovData, OVS.lijn, OVS.halte).filter(function (u) { return u.halte === OVS.uit; })[0];
      var p = function (voor, naam) { var x = el('p'); x.appendChild(el('span', voor)); x.appendChild(ovNaam('span', naam)); return x; };
      var vak = el('div', null, { id: 'ovVat' });
      [el('p', (l.soort === 'trein' ? 'Trein ' : 'Bus ') + l.nr), p('Van ', ovHalteNaam(OVS.halte)), p('Naar ', ovHalteNaam(OVS.uit)),
        el('p', aantal && aantal.keer === 1 ? '1 halte.' : (aantal ? aantal.keer : 0) + ' haltes.'), el('p', 'Verhalen zoeken...', { id: 'ovVerhalen' })].forEach(function (x) { vak.appendChild(x); });
      kinderen = [vak];
    }
    $('#ovKop').textContent = kop;
    var u = $('#ovUitleg'); u.textContent = uitleg;
    if (stap === 'lijn') { u.setAttribute('data-eigen', ''); u.setAttribute('lang', 'nl'); } else { u.removeAttribute('data-eigen'); u.removeAttribute('lang'); }
    lijst.replaceChildren.apply(lijst, kinderen);
    window.scrollTo(0, 0);
    if (stap === 'klaar') ovTel(OVS.nr);
  }
  // Hoeveel verhalen er langs deze reis liggen, voor je start.
  function ovTel(nr) {
    ovPlekken().then(function (r) {
      var e = $('#ovVerhalen'); if (nr !== OVS.nr || !e) return;
      var n = r.stops.length;
      e.textContent = !n ? 'Langs deze weg ken ik nog geen verhaal. Ik tel wel je haltes.' : n === 1 ? 'Ik ken 1 plek met een verhaal langs deze weg.' : 'Ik ken ' + n + ' plekken met een verhaal langs deze weg.';
    }, function () { var e = $('#ovVerhalen'); if (nr === OVS.nr && e) e.textContent = 'De verhalen zijn nu niet te laden.'; });
  }
  function ovPlekken() {
    var reis = OVK.reis(ovData, OVS.lijn, OVS.halte, OVS.uit);
    return Promise.all([laad(), maatLaad(), streekLaad()]).then(function (d) {
      var kan = plekkenLijst(d).filter(function (s) { return !s.plaats && hoorbaar(s); });
      var sm = OVK.langs(reis, kan, K.NAAST_MAX_M);
      return { reis: reis, sm: sm.map(function (x) { return { id: x.p.id, meter: x.meter, naastLijn: x.afstand }; }), stops: sm.map(function (x) { return x.p; }) };
    });
  }
  function ovOpen() {
    naarScherm('#ov'); OVS.lijst = []; $('#ovZoek').value = ''; ovToon('halte');
    ovStand('De haltes worden geladen...');
    ovLaad().then(function () { if (OVS.stap === 'halte') ovStand(''); }, function () { if (OVS.stap === 'halte') ovStand('De haltes zijn nu niet te laden. Probeer het zo nog eens.'); });
  }
  function ovTerug() {
    var naar = { lijn: 'halte', kant: 'lijn', uit: OVS.groep && OVS.groep.richtingen.length > 1 ? 'kant' : 'lijn', klaar: 'uit' }[OVS.stap];
    if (naar) { ovToon(naar); return; }
    OVS.nr++; $('#ov').hidden = true; $('#start').hidden = false; window.scrollTo(0, 0);
  }
  function ovBuurt() {
    if (!navigator.geolocation) { ovStand('Deze telefoon kan zijn plek niet doorgeven.'); return; }
    ovStand('Even kijken waar je bent...');
    var nr = ++OVS.nr;
    navigator.geolocation.getCurrentPosition(function (pos) {
      ovLaad().then(function (d) {
        if (nr !== OVS.nr) return;
        onthoudPlek(pos.coords.latitude, pos.coords.longitude);
        OVS.lijst = OVK.buurt(d, { lat: pos.coords.latitude, lon: pos.coords.longitude });
        ovToon('halte');
        ovStand(OVS.lijst.length ? '' : 'Ik ken hier geen halte in de buurt. Typ de naam.');
      }, function () { ovStand('De haltes zijn nu niet te laden. Probeer het zo nog eens.'); });
    }, function (fout) { if (nr === OVS.nr) { ovStand('Zonder je plek lukt dit niet. Typ de naam van de halte.'); plekMis(fout, $('#ovStand')); } }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  }
  function ovZoekt() {
    var q = $('#ovZoek').value, nr = ++OVS.nr;
    ovLaad().then(function (d) {
      if (nr !== OVS.nr) return;
      OVS.lijst = OVK.zoekNaam(d, q);
      ovToon('halte');
      ovStand(OVS.lijst.length ? '' : 'Ik ken geen halte met die naam.');
    }, function () { ovStand('De haltes zijn nu niet te laden. Probeer het zo nog eens.'); });
  }
  // Terwijl je typt: de haltes die passen, uit hetzelfde bestand. Past er niets, dan staat er gewoon niets.
  function ovRaad() {
    var q = $('#ovZoek').value, nr = ++OVS.nr;
    ovLaad().then(function (d) {
      if (nr !== OVS.nr || OVS.stap !== 'halte') return;
      OVS.lijst = q.trim().length < LW.RAAD_VANAF ? [] : OVK.zoekNaam(d, q).slice(0, LW.ZOEK_MAX);
      ovToon('halte'); ovStand('');
    }, function () { /* Zoek zegt het als de haltes er niet zijn */ });
  }
  function ovKies(b) {
    if (b.hasAttribute('data-ovhalte')) { OVS.halte = Number(b.getAttribute('data-ovhalte')); ovToon('lijn'); return; }
    if (b.hasAttribute('data-ovlijn')) {
      OVS.groep = OVK.lijnenBij(ovData, OVS.halte).filter(function (g) { return g.sleutel === b.getAttribute('data-ovlijn'); })[0];
      if (OVS.groep.richtingen.length === 1) { OVS.lijn = OVS.groep.richtingen[0].lijn; ovToon('uit'); } else ovToon('kant');
      return;
    }
    if (b.hasAttribute('data-ovkant')) { OVS.lijn = Number(b.getAttribute('data-ovkant')); ovToon('uit'); return; }
    OVS.uit = Number(b.getAttribute('data-ovuit')); ovToon('klaar');
  }
  // De grote Start: de rit maken en meteen beginnen (de tik mag je plek vragen en het scherm aanhouden).
  function ovStart() {
    var nr = OVS.nr;
    piepKlaar();
    ovPlekken().then(function (x) {
      if (nr !== OVS.nr || $('#ov').hidden) return;
      ovRit(x); ritStart();
    }, function () { ovStand('De rit is nu niet te maken. Probeer het zo nog eens.'); });
  }
  function ovRit(x) {
    stopRit(); stil();
    var r = x.reis;
    RIT = { ov: { reis: r, s: { voortgang: 0, halte: 1 }, gezegd: {} }, r: null, vervoer: 'ov', stops: x.stops, lijn: r.lijn, cum: r.cum, sm: x.sm, voortgang: 0, gehad: {}, kijk: null, kaart: null, ik: null, laatste: null, namen: K.ritNamen(x.stops),
      terug: function () { naarScherm('#ov'); ovToon('klaar'); } };
    naarScherm('#rit');
    kopZet((r.soort === 'trein' ? 'Trein ' : 'Bus ') + r.nr); $('#ritStop').hidden = true; $('[data-knop="ritStart"]').hidden = false; $('#ritPlekken').hidden = true;
    $('#ritStand').textContent = 'Tik op Start als je in de bus of trein zit.';
    $('#ritUitleg').textContent = 'Ik weet geen vertrektijden en geen omleidingen. Kijk bij de halte.' + (r.gaten.length ? ' Een stuk van deze lijn ken ik niet: daar is de lijn op de kaart gestippeld.' : '');
    $('#ritUitleg').hidden = false;
    tekenKaart();
  }
  // Voor "Ga verder": welke rit het was en hoe ver je was, in haltes en meters langs de lijn; je plek staat er niet in.
  function ovBewaar(nu) {
    var o = RIT.ov, l = ovData.lijnen[OVS.lijn]; o.bewaardT = nu;
    bewaarJson(OV_NU, { t: nu, lijn: OVS.lijn, nr: l.nr, van: OVS.halte, uit: OVS.uit, namen: [ovHalteNaam(OVS.halte), ovHalteNaam(OVS.uit)], voortgang: Math.round(o.s.voortgang), halte: o.s.halte, gezegd: Object.keys(o.gezegd), gehad: Object.keys(RIT.gehad) });
  }
  function ovVerder(o) {
    var geldt = wachtMerk();   // 678/641
    ovLaad().then(function (d) {
      if (!geldt()) return;
      var l = d.lijnen[o.lijn], n = Array.isArray(o.namen) ? o.namen : [];
      // de lijst met lijnen kan intussen vernieuwd zijn: dan is dit misschien een andere bus
      if (!l || l.nr !== o.nr || ovHalteNaam(o.van) !== n[0] || ovHalteNaam(o.uit) !== n[1] || !OVK.reis(d, o.lijn, o.van, o.uit)) { wisSleutel(OV_NU); verderToon(); meld('Deze rit is niet meer te openen. Kies hem opnieuw.'); return; }
      OVS.lijn = o.lijn; OVS.halte = o.van; OVS.uit = o.uit; piepKlaar();
      return ovPlekken().then(function (x) {
        if (!geldt()) return;
        ovRit(x); var s = RIT.ov.s; s.voortgang = Math.max(0, Math.min(Number(o.voortgang) || 0, x.reis.cum[x.reis.cum.length - 1])); s.halte = Math.max(1, Math.min(x.reis.haltes.length - 1, Math.floor(Number(o.halte)) || 1)); RIT.voortgang = s.voortgang;
        (Array.isArray(o.gezegd) ? o.gezegd : []).forEach(function (id) { RIT.ov.gezegd[id] = 1; }); (Array.isArray(o.gehad) ? o.gehad : []).forEach(function (id) { RIT.gehad[id] = 'bereikt'; });
        ritStart();
      });
    }).catch(function () { meld('De rit is nu niet te maken. Probeer het zo nog eens.'); });
  }
  // Een plek onderweg: waar zit je op de lijn, hoeveel haltes nog, en is er een verhaal aan de beurt. Zonder plek gebeurt er niets.
  function ovPlek(plek) {
    var o = RIT.ov, nu = Date.now(), snel = o.reis.soort === 'trein' ? 36 : 22;
    var verM = RIT.goedT ? K.verVan((nu - RIT.goedT) / 1000, plek.snelheid, snel, plek.nauwkeurig) * (window.__lrVer || 1) : 0;
    var s = OVK.volg(o.reis, o.s, plek, verM);
    o.s = s; RIT.voortgang = s.voortgang;
    if (s.opLijn) RIT.goedT = nu;
    if (s.er) wisSleutel(OV_NU); else if (!(nu - o.bewaardT < LOPEND_ELKE_MS)) ovBewaar(nu);
    var u = { voortgang: s.voortgang, vanRoute: !s.opLijn };
    kaartVolg(plek, nu, u); RIT.laatste = u;
    var st = OVK.stand(o.reis, s);
    $('#ritStand').textContent = st.zin;
    if (st.zeg && !o.gezegd[st.zeg.id]) { o.gezegd[st.zeg.id] = 1; o.wacht = st.zeg; }   // een nieuwe stap vervangt een oude die nog wachtte
    ovSeinTik();
    if (s.opLijn) {
      var b = OVK.aanDeBeurt(RIT.sm, s.voortgang, RIT.gehad);
      b.voorbij.forEach(function (id) { RIT.gehad[id] = 'voorbij'; });
      b.hier.forEach(function (id) { RIT.gehad[id] = 'bereikt'; });
      if (b.hier.length) { maatBereikt(b.hier); RIT.stopM = s.voortgang; }
      if (!$('#ritStop').hidden && !$('#ritStop').classList.contains('open') && RIT.stopM != null && s.voortgang - RIT.stopM > 1000 && !bezigMetVerhaal() && !(RIT.wacht && RIT.wacht.length) && !meldtNu() && window.innerWidth < 1000) $('#ritStop').hidden = true;
    }
    if (s.opLijn && !s.er) straksStand(u);
    klaarToon(s.er);
  }
  // 678/634: de stappen voor het uitstappen. Alleen de laatste ("hier moet je eruit") mag een verhaal onderbreken; de andere wachten tot het
  // verhaal uit is.
  function ovSeinTik() {
    var o = RIT && RIT.ov, z = o && o.wacht; if (!z || (z.id !== 'er' && (bezigMetVerhaal() || afslagKlinkt()))) return;
    o.wacht = null; zegAfslag(z.tekst, z.dubbel);
  }
  setInterval(ovSeinTik, window.__lrHoudTikMs || 1000);
  var DOEN = { halte: ovOpen, ovTerug: ovTerug, ovBuurt: ovBuurt, ovZoekt: ovZoekt, ovStart: ovStart, vrij: vrij, andereWeg: andereWeg, anders: andersOpen, andersRit: andersOpen, andersNee: andersDicht, andersHoud: andersDicht, andersJa: andersJa, routes: routes, plaatsen: plaatsen, hulp: hulpOpen, hulpTerug: function () { naarScherm('#start'); if (voertuigNu === 'trekker' || voertuigNu === 'scooter') toonVoertuig(voertuigNu); }, hier: hier, hierTerug: hierTerug, hierHeen: hierHeen, download: function () { download('app'); }, ritDownload: function () { download('rit'); }, alles: function () { download('alles'); }, alleVakken: function () { download('paden'); }, terug: terug,
    wissel: wissel, rondje: function () { maatOpen('rondje'); }, vannaar: function () { maatOpen('vannaar'); }, trMaak: trMaak,
    trZoekVan: function () { zoekVeld('trVanZoek'); }, trZoekNaar: function () { zoekVeld('trNaarZoek'); }, trHier: trHier, trVorige: trVorige,
    maatMeer: maatMeer, veerpont: veerOpen, veerTerug: veerTerug, veerStart: veerStart, veerEr: veerEr, veerVaarNog: veerVaarNog, veerAanKlaar: veerAf, veerProef: proefzin, veerNogEens: veerZeg, veerAnder: veerAnder, veerFout: veerFout, veerGeluid: veerGeluid,
    veerStop: function () { $('#veerVraag').hidden = false; $('[data-knop="veerStopNee"]').focus(); }, veerStopJa: veerAf, veerStopNee: function () { $('#veerVraag').hidden = true; },
    vnZoekVan: function () { zoekVeld('vnVanZoek'); }, vnZoekNaar: function () { zoekVeld('vnNaarZoek'); }, vnHier: vnHier,
    vnKaart: vnKaart, trKaart: trKaart, wijsTerug: wijsTerug, wijsDoel: wijsDoel, wijsBegin: wijsBegin, wijsVia: wijsVia,
    wegMag: function () { wegMeld('mag'); }, wegDicht: function () { wegMeld('dicht'); }, wegWel: wegWel, kmMin: function () { kmStapDoe(-1); }, kmPlus: function () { kmStapDoe(1); }, wegSmal: function () { wegMeld('smal'); }, volScherm: volScherm, andersom: andersom,
    soorten: soortenOpen, soortenTerug: soortenTerug,
    tussen: tussenOpen, tussenTerug: tussenDicht, tussenZoekt: tussenZoekt, tussenJa: tussenJa, tussenWeg: tussenWeg,
    zeg: zegTik, ritStart: ritStart, ritLuister: luister, ritTerug: ritTerug, ritStop: stopVraag, ritDoor: ritDoor, ritTochStop: ritTerug, ritKlaar: ritKlaar, klaarDeel: klaarDeel, klaarBewaar: klaarBewaar, klaarVerder: klaarVerder, onthoud: onthoudRit, vragen: vragenWissel, vraagOpen: vraagOpen, vraagLater: vraagLater, vraagDoor: vraagDoor, vraagAntwoord: function () { if (VRAAG.k) vraagAf('gezien'); },
    speurtocht: speurOpen, speurTerug: speurTerug, tochtOpen: function () { tochtOpen(false); }, tochtNieuw: function () { tochtOpen(true); }, tochtTerug: tochtTerug, maakNieuw: function () { maakOpen(null); }, makerTerug: makerTerug, krijgSpeel: function () { var n = leesJson(TOCHT_NU); if (MAAK.link) eigenSpeel(MAAK.link, !n || n.link !== SP.pakLink(MAAK.link)); }, krijgBewaar: krijgBewaar, krijgTerug: speurOpen, ritLees: leesWissel, ritPagina: ritPagina, overGids: overGids, overTerug: overTerug, vorigFout: vorigFout, vorigTerug: vorigTerug,
    zoomIn: function () { if (RIT && RIT.kaart) RIT.kaart.zoomIn(); }, zoomUit: function () { if (RIT && RIT.kaart) RIT.kaart.zoomOut(); },
    instel: instelOpen, instelTerug: instelTerug, proefzin: proefzin, hulpStem: proefzin, geluid: geluidWissel,
    camera: camWissel, camJa: camJa, camNee: camTerug, camTerug: camTerug, camKijk: camKijk, camKlaar: camTerug, camGoed: camGoed, camProef: camProefStart, camProefVolgende: camProefVolgende, camProefStop: camProefStop, camUit: function () { if (CAM.aan) camWissel(); camTerug(); },
    volg: volgWeer, kaartDraait: draaitWissel, ritMeer: meerWissel, schermAan: schermWissel, zak: zakOpen,
    maatTerug: maatTerug, maatMaak: maatMaak, loopTerug: loopTerug, loopZoek: function () { zoekVeld('loopZoek'); },
    pad: padOpen, padMooi: padMooi, padDicht: padDicht, padTerug: padDichtdoen, padWis: padWis, fout: foutVraag, foutTerug: foutTerug, ander: anderVerhaal, overWis: overWis,
    opScherm: opSchermDoe, mooi: function () { stijlKies(false); }, snel: function () { stijlKies(true); }, bewaard: bewaardOpen, bewaardTerug: bewaardTerug, bewaarRoute: bewaarRoute, deel: function () { deelOpen(); }, deelTerug: deelTerug, deelStuur: deelStuur, deelKopie: deelKopie, deelGpx: deelGpx,
    afdrukken: function () { window.print(); }, verAnder: verAnder, puntBewaar: puntBewaar, plekWis: plekWis, duimMeer: duimMeer, duimKlaar: duimKlaar, foto: fotoMaak, gpxKies: function () { $('#gpxBestand').click(); }, verderJa: verderJa, verderNee: verderNee, stemMisWeg: stemMisWeg };
  document.addEventListener('input', function (e) { if (e.target && e.target.closest && e.target.closest('.zoek')) raadTik(e.target); });
  document.addEventListener('keydown', function (e) {   // 678/690: Escape = "Nee, ga door"
    if (e.key !== 'Escape') return;
    var v = !$('#stopVraag').hidden ? ['ritDoor', 'ritMeer'] : !$('#veerVraag').hidden ? ['veerStopNee', 'veerStop'] : null; if (!v) return;
    e.preventDefault(); $('[data-knop="' + v[0] + '"]').click();
    var terugOp = $('[data-knop="' + v[1] + '"]'); if (terugOp) terugOp.focus({ preventScroll: true });
  });
  document.addEventListener('keydown', function (e) {   // Enter in een zoekveld = Zoek
    if (e.key !== 'Enter' || !e.target) return;
    if (ZOEKVELD[e.target.id] && e.target.id !== 'tussenZoek') zoekVeld(e.target.id);
    else if (e.target.id === 'tussenZoek') tussenZoekt();
    else if (e.target.id === 'puntNaam') puntNoem();
    else if (e.target.id === 'ovZoek') ovZoekt();
    else if (e.target.id === 'tochtVeld' && TOCHT.st) tochtKlik(TOCHT.st.stap === 'slot' ? 'slot' : 'kijk');
  });
  document.addEventListener('click', function (e) {
    var q = e.target.closest('[data-keuze]'), f = e.target.closest('[data-fout]'), pf = e.target.closest('[data-pagfout]'), tk = e.target.closest('[data-trkeuze]');
    var vt = e.target.closest('[data-voertuig]'), si = e.target.closest('[data-instel]'), st = e.target.closest('[data-tempo]'), ss = e.target.closest('[data-stem]');
    if (si) { instelWissel(si.getAttribute('data-instel')); return; }
    var lg = e.target.closest('[data-laag]'), hl = e.target.closest('[data-hierluister]');
    if (lg) { instelWissel(lg.getAttribute('data-laag')); laagKnoppen(); return; }
    if (hl) { hierLuister(hl.getAttribute('data-hierluister')); return; }
    var spr = e.target.closest('[data-taal]');
    var lk = e.target.closest('[data-luister]'), mc = e.target.closest('[data-mic]');
    var du = e.target.closest('[data-duim]'); if (du) { duimKies(du.getAttribute('data-duim'), du.getAttribute('data-i')); return; }
    if (lk) { luisterZet(lk.getAttribute('data-luister'), lk.getAttribute('data-id')); return; }
    if (mc) { micTik(mc); return; }
    if (spulTik(e.target) || speurTik(e.target)) return;
    if (spr) { taalKies(spr.getAttribute('data-taal')); return; }
    var ds = e.target.closest('[data-stand]'), dd = e.target.closest('[data-dichtbij]');   // 678/609
    if (ds) { standKies(ds.getAttribute('data-stand')); return; } if (dd) { dichtbijKies(dd.getAttribute('data-dichtbij')); return; }
    var na = e.target.closest('[data-nacht]'); if (na) { nachtKies(na.getAttribute('data-nacht')); return; }
    if (st) { tempoKies(st.getAttribute('data-tempo')); return; }
    if (ss) { stemKies(ss.getAttribute('data-stem')); return; }
    if (vt) { kiesVoertuig(vt.dataset.voertuig); return; }
    var ov = e.target.closest('#ovLijst button'); if (ov) { ovKies(ov); return; }
    if (e.target.closest('[data-scooter]')) { scooterKies(e.target.closest('[data-scooter]').getAttribute('data-scooter')); return; }
    if (e.target.closest('[data-veer]')) { veerKies(e.target.closest('[data-veer]').dataset.veer); return; }
    if (e.target.closest('[data-lading]')) { tr.lading = e.target.closest('[data-lading]').dataset.lading === 'true'; trTeken(); trMeld(''); return; }
    if (e.target.closest('[data-trplek]')) { trPlekBewaar(e.target.closest('[data-trplek]').getAttribute('data-trplek')); return; }
    if (tk) { tr[tk.dataset.trkeuze] = !tr[tk.dataset.trkeuze]; if (tk.dataset.trkeuze === 'kenteken') tr.kentekenWeet = false; trBewaar(); trTeken(); trMeld(''); return; }
    var ke = e.target.closest('[data-kent]'); if (ke) { tr.kenteken = false; tr.kentekenWeet = ke.dataset.kent === 'weet'; trBewaar(); trTeken(); trMeld(''); return; }
    if (q) { kiesKnop(q.dataset.keuze, q.dataset.waarde); return; }
    if (f) { foutMeld(f.dataset.fout); return; }
    var vf = e.target.closest('[data-vorigfout]'); if (vf) { vorigMeld(vf.getAttribute('data-vorigfout')); return; }
    if (pf) { pagFoutMeld(pf.dataset.i, pf.dataset.pagfout); return; }
    var k = e.target.closest('[data-knop]');
    if (k && k.dataset.knop === 'loop') { loop(k.dataset.route, k.dataset.van === 'pagina'); return; }
    if (k && k.dataset.knop === 'pagina') { toonPagina(k.dataset.soort, k.dataset.slug); return; }
    if (k && k.dataset.knop === 'pagLuister') { pagLuister(k.dataset.i); return; }
    if (k && k.dataset.knop === 'pagFout') { pagFout(k.dataset.i); return; }
    if (k && k.dataset.knop === 'pagFoutTerug') { pagFoutTerug(k.dataset.i); return; }
    // Een knop van het startscherm doet alleen iets als hij bij dit voertuig hoort.
    if (k && k.closest('#startKnoppen') && !V.mag(voertuigNu, k.dataset.knop)) return;
    if (k && DOEN[k.dataset.knop]) DOEN[k.dataset.knop]();
  });
  // Welk voertuig? Wie al koos, komt daar meteen terug; anders eerst de tegels. Een keuze van voor 678/561
  // ("Ik rijd trekker") blijft de trekker; "Ik wil iets zien" kiest een keer opnieuw.
  var bewaard = '';
  try { bewaard = localStorage.getItem(VOERTUIG_SLEUTEL) || V.vanOud(localStorage.getItem(INGANG_OUD) || ''); } catch (e) { bewaard = ''; }
  laatstePlek();   // ouder dan zeven dagen gaat meteen weg
  toonVoertuig(bewaard);
  micKlaar();
  TL.begin(!!bewaard, taalWissel);
  linkOpen();   // kwam je binnen met een gedeelde route?
  schermToon(); kaartKnoppen(); geluidToon();   // de schakelaars tonen hun stand vanaf het begin
  // 678/620: wat er NU gebeurt, in getallen: rijd je, klinkt er iets, komt er een afslag?
  function nuStand() {
    var u = RIT && RIT.laatste, nu = Date.now(), h = RIT && RIT.hier, v = Math.max(RIT ? A.SNELHEID[rijdtAls()] || 1 : 1, h && h.snelheid > 0 ? h.snelheid : 0), af = null;
    ((RIT && RIT.afslagen) || []).forEach(function (a) { var s = u ? Math.abs(a.opMeter - u.voortgang) / v : null; if (s != null && (af == null || s < af)) af = s; });
    return { loopt: !!(RIT && RIT.loopt) || VEER.loopt, voertuig: voertuigNu, hier: h || null, stop: (RIT && RIT.stop) || null, snelheid: h ? h.snelheid : null, afslagS: af, afslagGeledenS: STEM.afslagTot ? Math.max(0, (nu - STEM.afslagTot) / 1000) : null,
      verhaal: klinkt() || bezigMetVerhaal() || !!STEM.houd || !!(RIT && RIT.wacht && RIT.wacht.length) || afslagKlinkt(), vraag: !$('#vraagVak').hidden || meldtNu() || !$('#stopVraag').hidden,
      sleutel: RIT && RIT.verhaal && RIT.verhaalVan ? sleutelVan(RIT.stop, RIT.verhaalVan) : '', schermUit: !$('#zak').hidden || document.visibilityState !== 'visible',
      bezig: $('#rit').hidden || !$('#ritMeer').hidden || $('#ritStop').classList.contains('open'), scherm: SCHERMEN.filter(function (q) { return !$(q).hidden; })[0] || '', taal: TL.taal() };
  }
  window.__lrNieuw = { reisPlek: vnEigen, vooruit: function () { return !VOORUIT ? '' : VOORUIT.af ? 'klaar' : 'bezig'; }, reis: function () { return !$('#trekker').hidden ? (TRREIS && TRREIS.s === trSleutel() ? 'klaar' : '') : !REIS || REIS.s !== reisSleutel() ? '' : REIS.af ? 'klaar' : 'bezig'; }, camera: function () { return { aan: CAM.aan, stroom: !!CAM.stroom, stand: camStand(), open: !!CAM.open, plekken: CAM.alle ? CAM.alle.length : 0 }; }, nu: nuStand, hulp: { el: el, zeg: function (t) { return zeg(t); }, naam: function (n) { telefoonStem(n, { naam: n, tekst: n, vol: n, basis: 0 }); }, deelLink: deelLink, instelOpen: instelOpen, basisAdres: basisAdres, plaatsen: function () { return (data && data.plaatsen) || []; } }, ov: function () { return { stap: OVS.stap, rit: RIT && RIT.ov ? { s: RIT.ov.s, haltes: RIT.ov.reis.haltes, lijn: RIT.lijn, cum: RIT.cum, sm: RIT.sm, stukken: RIT.ov.reis.stukken } : null }; }, speur: function () { return { sp: RIT && RIT.sp, vragen: RIT && RIT.vragen, tocht: TOCHT.st, k: VRAAG.k }; }, vraagTik: vraagTik, spullen: function () { return { routes: leesRoutes(), ritten: S.schoonRitten(leesJson(RIT_SLEUTEL)), plekken: mijnPlekken(), laatst: laatst(), lopend: leesJson(LOPEND_SLEUTEL), deel: DEEL.link, qr: DEEL.qr }; }, gpxOpen: gpxOpen, laad: laad, loop: loop, geluid: function () { return Promise.resolve(RIT && RIT.stilKlaar).then(function () { return RIT ? geluidVanRit(RIT) : []; }); }, wijs: function () { return { punt: WIJS.punt, via: keuze.via.slice(), kaart: !!WIJS.kaart }; },
    wijsTik: function (q) { if (WIJS.kaart) WIJS.kaart.fire('click', { latlng: window.L.latLng(q.lat, q.lon) }); },
    tussen: function () { var t = TUSSEN.voorstel; return { open: !$('#tussen').hidden, kan: tussenKan(), punt: TUSSEN.punt, kaart: !!TUSSEN.kaart, oud: !!tussenOud(),
      voorstel: t ? { omM: t.omM, omMin: t.omMin, doelM: t.doelM, stopM: t.via.stopM, meters: t.via.meters, punt: t.punt } : null }; },
    veerTik: veerTik, tussenKies: tussenKies, tussenTik: function (q) { if (TUSSEN.kaart) TUSSEN.kaart.fire('click', { latlng: window.L.latLng(q.lat, q.lon) }); },
    hierKaart: function () { return HIER.kaart; },
    lagen: function () { return Object.keys(LAAG.klaar || {}).filter(function (x) { return x === 'wandel' || x === 'fiets'; }); },
    onderweg: function () { return { loopt: !!(RIT && RIT.loopt), volg: RIT ? RIT.volg : null, draait: draaitNu(), gedraaid: !!(RIT && RIT.gedraaid), hoek: RIT ? RIT.hoek : null, koers: RIT && RIT.koers ? RIT.koers.koers : null, scherm: SCHERM.stand, slot: !!SCHERM.slot, zak: !$('#zak').hidden, zakRust: $('#zak').classList.contains('rust'), zoom: RIT && RIT.kaart ? RIT.kaart.getZoom() : null, midden: RIT && RIT.kaart ? RIT.kaart.getCenter() : null }; }, voertuig: function () { return voertuigNu; }, afslag: function () { return { piep: PIEP.keren, dubbel: PIEP.dubbel, hervat: STEM.hervat, afslagen: RIT && RIT.afslagen, opnieuw: RIT && RIT.opnieuw, lijn: RIT && RIT.lijn, cum: RIT && RIT.cum, stops: RIT && RIT.stops.map(function (x) { return x.id; }), eind: RIT && (RIT.stops.filter(function (x) { return x.eind; })[0] || {}).id, sm: RIT && RIT.sm, gehad: RIT && RIT.gehad, voortgang: RIT && RIT.voortgang,
      plekken: RIT && RIT.stops.map(function (x) { return { id: x.id, lat: x.lat, lon: x.lon, naam: schermNaam(x) }; }),
      benen: RIT && RIT.benen && RIT.benen.map(function (b) { return { beginM: b.beginM, eindM: b.eindM }; }) }; }, ritPlek: ritPlek, rit: function () { return RIT; }, pagina: function () { return PAG; },
    instel: function () { return Object.assign(klinkStand(), { tempo: tempoNu(), stem: lees(stemSleutel(TL.taal())), leesTot: RIT ? RIT.leesTot || 0 : 0 }); },
    stem: function () { return { bron: STEM.bron, bezig: STEM.bezig, klinkt: klinkt() }; }, stemRust: function () { return { wacht: !!STEM.houd, perS: STEM.perS }; }, zetPerS: function (n) { STEM.perS = n; }, houdTik: houdTik, stil: stil, zegAfslag: zegAfslag };
})();
