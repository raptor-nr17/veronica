// Luisterroute (proef): het voertuig is de eerste vraag (678/561). Deze tabel is de ENE plek die zegt welk voertuig er
// is, of het al werkt, en welke keuze bij welk voertuig hoort. Het scherm tekent alleen wat hier staat; de toets
// vergelijkt het scherm met deze tabel. Rekent alleen: geen scherm, geen opslag, geen netwerk.
(function (root) {
  'use strict';
  // De plaatjes zijn zelf getekend: lijnen in de kleur van de tekst (dus nooit alleen kleur), 48 bij 48.
  var P = function (d) { return '<svg viewBox="0 0 48 48" width="56" height="56" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var PLAATJE = {
    lopen: P('<circle cx="26" cy="7.5" r="4" fill="currentColor" stroke="none"/><path d="M25 15l-5 12 6 7 2 10M20 27l-6 16M25 15l8 7 6 2M23 17l-8 5-2 7"/>'),
    fiets: P('<circle cx="11" cy="33" r="8"/><circle cx="37" cy="33" r="8"/><path d="M11 33l8-15h13l5 15M19 18l8 15h10M27 33l5-15M15 18h7M30 12h6"/>'),
    auto: P('<path d="M4 31v-6l5-2 4-9h20l5 9 6 2v6h-4M14 31h20M11 23h26"/><circle cx="11" cy="32" r="4"/><circle cx="37" cy="32" r="4"/>'),
    boot: P('<path d="M4 31h40l-6 9H10zM24 6v21M24 8l13 17H24M20 12L10 25h10"/>'),
    ov: P('<rect x="7" y="7" width="34" height="28" rx="5"/><path d="M7 23h34M24 7v16M13 41l2-6M35 41l-2-6"/><circle cx="15" cy="29" r="1.6" fill="currentColor"/><circle cx="33" cy="29" r="1.6" fill="currentColor"/>'),
    scooter: P('<circle cx="10" cy="35" r="6"/><circle cx="38" cy="35" r="6"/><path d="M10 35h18l6-19h5M30 16h-5M16 35v-9h-7l-3 5M17 26h10"/>'),
    trekker: P('<circle cx="15" cy="32" r="11"/><circle cx="15" cy="32" r="3"/><circle cx="39" cy="36" r="6"/><path d="M26 32h7M8 23V9h15l3 12h13l3 9M23 9v12M39 21v-8"/>')
  };
  // werkt: false = de tegel staat er nog niet. `wacht` zegt waarom.
  var VOERTUIGEN = [
    { id: 'lopen', woord: 'Lopen', vervoer: 'wandelen', routes: ['W', 'VEER'], routesKnop: 'Wandelroutes', werkt: true },
    { id: 'fiets', woord: 'Fiets', vervoer: 'fietsen', routes: ['F', 'VEER'], routesKnop: 'Fietsroutes', werkt: true },
    { id: 'auto', woord: 'Auto', vervoer: 'auto', routes: ['A'], routesKnop: 'Autoroutes', werkt: true },
    { id: 'boot', woord: 'Boot', vervoer: null, bewaar: 'varen', routes: ['B'], routesKnop: 'Vaarroutes', werkt: true },
    { id: 'ov', woord: 'Bus of trein', vervoer: null, routes: [], werkt: true },
    { id: 'scooter', woord: 'Scooter', vervoer: null, routes: [], werkt: true },
    { id: 'trekker', woord: 'Trekker', vervoer: null, routes: [], werkt: true }
  ];
  // Een keuze op het startscherm. `bij` = de voertuigen waar hij bij hoort. `klaar: false` = hoort erbij, maar is nog niet
  // gebouwd: dan staat er GEEN knop. `groot` = een grote knop; hooguit vijf per voertuig.
  // Varen wordt nooit uitgerekend (81): de boot heeft alleen de vaste vaarroutes, geen rondje en geen van-naar.
  var KEUZES = [
    { id: 'rondje', knop: 'Een rondje', onder: 'Jij kiest hoe lang', bij: ['lopen', 'fiets', 'auto'], groot: true, klaar: true },
    { id: 'vannaar', knop: 'Van … naar …', onder: 'Naar een plaats of een adres', bij: ['lopen', 'fiets', 'auto'], groot: true, klaar: true },
    { id: 'vrij', knop: 'Vertel onderweg', onder: 'Zonder route, gewoon op pad', bij: ['lopen', 'fiets', 'auto', 'boot'], groot: true, klaar: true },
    { id: 'routes', knop: '', onder: 'Kant en klaar, met verhalen', bij: ['lopen', 'fiets', 'auto', 'boot'], groot: true, klaar: true },
    { id: 'veerpont', knop: 'De veerpont', onder: 'Stavoren en Enkhuizen, met verhalen', bij: ['boot'], groot: true, klaar: true },
    { id: 'speurtocht', knop: 'Speurtocht', onder: 'Met een groep, of alleen', bij: ['lopen'], groot: true, klaar: true },
    { id: 'halte', knop: 'Kies je bus of trein', onder: 'Met verhalen langs de lijn', bij: ['ov'], groot: true, klaar: true },
    { id: 'hier', knop: 'Wat is hier?', onder: '', bij: ['lopen', 'fiets', 'auto', 'boot', 'ov'], groot: false, klaar: true },
    { id: 'plaatsen', knop: 'Plaatsen', onder: '', bij: ['lopen', 'fiets', 'auto', 'boot', 'ov'], groot: false, klaar: true },
    { id: 'bewaard', knop: 'Bewaard', onder: '', bij: ['lopen', 'fiets', 'auto', 'boot'], groot: false, klaar: true },
    { id: 'download', knop: 'Download voor onderweg', onder: 'Zonder geluid. Dat haal je op bij je route.', bij: ['lopen', 'fiets', 'auto', 'boot', 'ov'], groot: false, klaar: true },
    { id: 'instel', knop: 'Instellingen', onder: '', bij: ['lopen', 'fiets', 'auto', 'boot', 'ov'], groot: false, klaar: true },
    { id: 'hulp', knop: 'Hulp', onder: '', bij: ['lopen', 'fiets', 'auto', 'boot', 'ov'], groot: false, klaar: true },
    { id: 'trekkerroute', knop: 'Trekkerroute', onder: '', bij: ['trekker'], groot: true, klaar: true },
    // Wat er nog bij komt. Het staat hier, zodat er niets uit de oude app stil verdwijnt.
    { id: 'flitsers', knop: 'Flitsers en wegwerk', onder: '', bij: ['auto'], groot: false, klaar: false },
    { id: 'bruggen', knop: 'Bruggen en sluizen', onder: '', bij: ['boot'], groot: false, klaar: false },
    { id: 'scooterroute', knop: 'Scooterroute', onder: '', bij: ['scooter'], groot: true, klaar: true }
  ];
  var MAX_GROOT = 5;
  function voertuig(id) { return VOERTUIGEN.filter(function (v) { return v.id === id; })[0] || null; }
  function tegels() { return VOERTUIGEN.filter(function (v) { return v.werkt; }); }
  // Wat er voor dit voertuig op het startscherm staat, in de volgorde van de tabel.
  function keuzes(id) {
    var v = voertuig(id);
    if (!v || !v.werkt) return [];
    return KEUZES.filter(function (k) { return k.klaar && k.bij.indexOf(id) >= 0; }).map(function (k) {
      return { id: k.id, knop: k.id === 'routes' ? v.routesKnop : k.knop, onder: k.onder, groot: k.groot };
    });
  }
  function mag(id, keuze) { return keuzes(id).some(function (k) { return k.id === keuze; }); }
  // Hoort deze vaste route bij dit voertuig? De letter voor het cijfer zegt het (W, F, A, B); de veerpont heet VEER.
  function routeSoort(code) { return /^[A-Z]\d+$/.test(code) ? code.charAt(0) : code; }
  // Een bewaarde of gedeelde route draagt zijn vervoer ('wandelen', 'fietsen', 'auto', 'varen'): dit is het voertuig erbij.
  function vanVervoer(vervoer) { var v = VOERTUIGEN.filter(function (x) { return x.werkt && (x.vervoer === vervoer || x.bewaar === vervoer); })[0]; return v ? v.id : ''; }
  function vanRoute(code) { var v = VOERTUIGEN.filter(function (x) { return x.werkt && x.routes.indexOf(routeSoort(code)) >= 0; })[0]; return v ? v.id : ''; }
  function routeBij(id, code) { var v = voertuig(id); return !!v && v.routes.indexOf(routeSoort(code)) >= 0; }
  // Een oude keuze (678/553: "zien" of "trekker") omzetten: de trekker blijft de trekker, de rest kiest opnieuw.
  function vanOud(ingang) { return ingang === 'trekker' ? 'trekker' : ''; }
  var api = { VOERTUIGEN: VOERTUIGEN, KEUZES: KEUZES, PLAATJE: PLAATJE, MAX_GROOT: MAX_GROOT, voertuig: voertuig, tegels: tegels, keuzes: keuzes,
    mag: mag, routeSoort: routeSoort, routeBij: routeBij, vanVervoer: vanVervoer, vanRoute: vanRoute, vanOud: vanOud };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRVoertuig = api;
})(typeof window !== 'undefined' ? window : globalThis);
