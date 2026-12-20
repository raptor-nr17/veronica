// europa/laden.js -- Havenoorlog Europa, "De Opmars van het Noorden": het gedeelde laadwerk voor alle delen.
// Elk deel (deel2.js, deel3.js, ...) staat in EEN eigen bestand en meldt zich hier aan met EUROPA_DELEN.registreer({...}).
// De motor (wereld/oorlog.html) wordt NIET aangepast: opmars.html haalt hem op, zet er drie kleine haken in (zie HAKEN) en
// schrijft hem als pagina weg. Verandert de motor zo dat een haak niet meer past, dan zegt deze pagina dat hardop (en de check
// check_europa_deel2.js gaat rood) in plaats van stil terug te vallen op Deel 1.
(function () {
  'use strict';
  const DELEN = [];
  const api = {
    DELEN,
    // een deel: { deel: 2, titel: 'Nederland', kaarten: { 'e-nl-...': {...} }, missies: [ {...} ], verhaal: 'korte zin voor het menu' }
    registreer(d) { if (d && d.deel && !DELEN.some((x) => x.deel === d.deel)) DELEN.push(d); DELEN.sort((a, b) => a.deel - b.deel); },
    // Door de motor aangeroepen vlak voor MISSIES wordt gekozen: kaarten en missies erbij, hoofdstuk per deel.
    // een deel kan zijn missies later laten verrijken (deelN-leven.js): extra gebeurtenissen en verhaal, los van de gegevens zelf
    verrijk(deel, fn) { (api.VERRIJK[deel] = api.VERRIJK[deel] || []).push(fn); },
    VERRIJK: {},
    pas(KAARTEN, EUROPA, HOOFDSTUKKEN, KEUZES) {
      if (api.pasAlt && api.stijl && api.stijl() === 'afwisselend') api.pasAlt(KAARTEN, EUROPA);
      for (const id of Object.keys(api.kaartDetail || {})) if (KAARTEN[id]) for (const k of Object.keys(api.kaartDetail[id])) KAARTEN[id][k] = (KAARTEN[id][k] || []).concat(api.kaartDetail[id][k]);
      for (const d of DELEN) {
        for (const fn of (api.VERRIJK[d.deel] || [])) fn(d.missies);
        api.VERRIJK[d.deel] = [];
        Object.assign(KAARTEN, d.kaarten || {});
        const hfd = HOOFDSTUKKEN.push('Deel ' + d.deel + ': ' + d.titel) - 1;
        for (const m of d.missies) { m.hfd = hfd; m.deel = d.deel; EUROPA.push(m); }
        if (d.opKeuzes) d.opKeuzes(KEUZES);
      }
      api.klaar = true;
    },
    menuTekst() {
      const n = 13 + DELEN.reduce((s, d) => s + d.missies.length, 0);
      return 'De Opmars van het Noorden: ' + n + ' missies, van Friesland (deel 1) ' + (DELEN.length ? 'via ' + DELEN.map((d) => d.titel).join(', ') + ' ' : '') + 'verder het zuiden in. Elke kaart lijkt op de echte plek. Het Bewind heeft het noorden bezet; Bosma, Tjits en Bauke trekken eropaf.';
    },
  };
  // De haken in de motor: [naam, zoektekst, vervanging]. Elke zoektekst moet precies een keer voorkomen.
  const DELEN_SCRIPTS = (lijst) => lijst.map((s) => '<script src="' + s + '"></' + 'script>').join('\n');
  api.HAKEN = (scripts) => [
    ['scripts', '<script type="module">', DELEN_SCRIPTS(scripts) + '\n<script type="module">'],
    ['missies', 'const MISSIES = EUROPA_AAN ? EUROPA : HAVEN_MISSIES;', 'if (EUROPA_AAN && window.EUROPA_DELEN) window.EUROPA_DELEN.pas(KAARTEN, EUROPA, HOOFDSTUKKEN, KEUZES);\nconst MISSIES = EUROPA_AAN ? EUROPA : HAVEN_MISSIES;'],
    ['konvooi', "' busjes turf zijn in Bolsward.'", "' busjes ' + (M.konvooi.lading || 'turf') + ' zijn in ' + (M.konvooi.plaats || 'Bolsward') + '.'"],
    ['tik', "function verhaalStap(dt) {\n  if (!M) return; const k = KEUZES;", "function verhaalStap(dt) {\n  if (!M) return; const k = KEUZES;\n  if (EUROPA_AAN && window.EUROPA_DELEN && window.EUROPA_DELEN.tik) window.EUROPA_DELEN.tik(dt, { maak, ents, BASIS, teams, melding, radio, tijd, VELD_X, NT, M, VS, afstand });"],
    ['eind', "  if (M && M.doel === 'terpen' && zijn && (VS.f.terpT || 0) >= M.terpS)", "  if (EUROPA_AAN && window.EUROPA_DELEN && window.EUROPA_DELEN.eind) { const x = window.EUROPA_DELEN.eind({ ents, BASIS, M, VS, tijd, VELD_X }); if (x) { if (x.win) zijn = false; if (x.lose) mijn = false; if (x.tekst) doelTekst = x.tekst; } }\n  if (M && M.doel === 'terpen' && zijn && (VS.f.terpT || 0) >= M.terpS)"],
    ['model', "function meshKern(e) {\n  const t = e.team, k = e.kind, g = new THREE.Group();", "function meshKern(e) {\n  const t = e.team, k = e.kind, g = new THREE.Group();\n  if (EUROPA_AAN && window.EUROPA_DELEN && window.EUROPA_DELEN.model) { const m = window.EUROPA_DELEN.model(e, { THREE, doos, cyl, bol, TDM, TCM, M }); if (m) return m; }"],
    ['schade', "function schade(doel, n, door) {\n  if (!levend(doel)) return;", "function schade(doel, n, door) {\n  if (!levend(doel)) return;\n  if (EUROPA_AAN && window.EUROPA_DELEN && window.EUROPA_DELEN.schade) n = window.EUROPA_DELEN.schade(doel, n, door, { ents, tijd });"],
    ['postnaam', "t = 'Terpen: ' + POSTEN", "t = ((M && M.postNaam) || 'Terpen') + ': ' + POSTEN"],
    ['postwin', "doelTekst = 'Gewonnen! Alle terpen zijn van jou.'", "doelTekst = (M.postWin || 'Gewonnen! Alle terpen zijn van jou.')"],
    ['menutekst', "'Deel 1: Friesland. Dertien missies op kaarten die lijken op de echte plek. Na het verhaal van Havenoorlog: het Bewind heeft het noorden bezet.'", '(window.EUROPA_DELEN ? window.EUROPA_DELEN.menuTekst() : "Deel 1: Friesland.")'],
  ];
  api.pasToe = (tekst, scripts) => {
    for (const [naam, zoek, nieuw] of api.HAKEN(scripts)) {
      const n = tekst.split(zoek).length - 1;
      if (n !== 1) throw new Error('haak "' + naam + '" past niet meer op de motor (' + n + 'x gevonden)');
      tekst = tekst.replace(zoek, () => nieuw);
    }
    return tekst;
  };
  // De pagina opmars.html roept dit aan met de lijst deelbestanden die ze zelf al heeft geladen.
  // de startpagina: hoe wil je spelen? (een tik; onthouden)
  api.kiesStijl = function () {
    return new Promise((klaar) => {
      let nu = 'klassiek'; try { nu = localStorage.getItem('europa-stijl') === 'afwisselend' ? 'afwisselend' : 'klassiek'; } catch (e) { /* geen opslag */ }
      document.body.textContent = '';
      const wrap = document.createElement('div'); wrap.style.cssText = 'max-width:640px;margin:0 auto;font:20px/1.4 system-ui,sans-serif;color:#fff;padding:24px';
      const h = document.createElement('h1'); h.textContent = 'De Opmars van het Noorden'; h.style.cssText = 'font-size:30px;margin:0 0 8px'; wrap.appendChild(h);
      const p = document.createElement('p'); p.textContent = 'Hoe wil je spelen? Je kunt dit later weer wijzigen: kom terug naar deze pagina.'; wrap.appendChild(p);
      const maak = (id, titel, uitleg) => { const b = document.createElement('button'); b.style.cssText = 'display:block;width:100%;min-height:84px;margin:12px 0;padding:14px 18px;text-align:left;font:inherit;border-radius:14px;border:3px solid ' + (nu === id ? '#ffe98a' : '#456') + ';background:#16384f;color:#fff;cursor:pointer';
        const t = document.createElement('b'); t.textContent = titel + (nu === id ? '  (laatste keuze)' : ''); b.appendChild(t); b.appendChild(document.createElement('br')); b.appendChild(document.createTextNode(uitleg));
        b.onclick = () => { try { localStorage.setItem('europa-stijl', id); } catch (e) { /* geen opslag */ } klaar(); }; wrap.appendChild(b); };
      maak('klassiek', 'Klassiek: bases slopen', 'Bouw een basis en vernietig die van het Bewind. Zoals het altijd was.');
      maak('afwisselend', 'Afwisselend: elke missie een eigen doel', 'Burgers evacueren, een brug houden, een haven veroveren, een konvooi begeleiden. Het slopen van hun basis werkt nog steeds.');
      document.body.appendChild(wrap);
    });
  };
  api.start = async function (scripts) {
    const q = new URLSearchParams(location.search);
    if (q.get('veldtocht') !== 'europa') { q.set('veldtocht', 'europa'); history.replaceState(null, '', location.pathname + '?' + q.toString()); }
    if (!q.get('missie') && !q.get('stijl')) await api.kiesStijl();
    try {
      const r = await fetch('oorlog.html', { cache: 'no-cache' });
      if (!r.ok) throw new Error('de motor is niet te laden (' + r.status + ')');
      const tekst = api.pasToe(await r.text(), scripts);
      document.open(); document.write(tekst); document.close();
    } catch (e) {
      document.body.textContent = '';
      const p = document.createElement('p'); p.style.cssText = 'font:20px system-ui;padding:24px;color:#fff';
      p.textContent = 'Havenoorlog Europa kan niet starten: ' + (e && e.message || e) + '. Deel 1 staat gewoon op europa.html.'; document.body.appendChild(p);
    }
  };
  if (typeof window !== 'undefined') window.EUROPA_DELEN = api; else module.exports = api;
})();
