// Luisterroute (proef): de instellingen (678/570). Een plek voor alles wat je kunt instellen, in groepen, met een goede
// stand als begin. Rekent alleen: geen scherm, geen opslag, geen netwerk. app.js bewaart en tekent.
(function (root) {
  'use strict';
  // Elke instelling: de sleutel in de opslag van dit toestel, de stand waarmee hij begint, en wat er mag staan.
  // `sleutel` van scherm en draait is die van 678/564: wie die al koos houdt zijn keuze.
  var LIJST = [
    { id: 'verhalen', groep: 'stem', naam: 'Verhalen voorlezen', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_verhalen' },
    { id: 'afslagen', groep: 'stem', naam: 'Afslagen voorlezen', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_afslagen' },
    { id: 'piep', groep: 'stem', naam: 'Piepje voor een afslag', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_piep' },
    { id: 'tempo', groep: 'stem', naam: 'Hoe snel de stem praat', begin: 'gewoon', mag: ['rustig', 'gewoon', 'vlot'], sleutel: 'lrnieuw_tempo' },
    { id: 'scherm', groep: 'scherm', naam: 'Scherm blijft aan', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_scherm' },
    { id: 'draait', groep: 'kaart', naam: 'Kaart draait mee', begin: '', mag: ['', 'aan', 'uit'], sleutel: 'lrnieuw_kaart_draait' },
    { id: 'schuin', groep: 'kaart', naam: 'Schuin vooruit kijken', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_schuin' },
    { id: 'zoomt', groep: 'kaart', naam: 'Kaart zoomt mee', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_kaart_zoomt' },
    { id: 'dichtbij', groep: 'kaart', naam: 'Hoe dichtbij is de kaart?', begin: 'gewoon', mag: ['verder', 'gewoon', 'dichterbij'], sleutel: 'lrnieuw_dichtbij' },
    { id: 'spoor', groep: 'kaart', naam: 'Mijn spoor op de kaart', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_spoor' },   // 678/621
    { id: 'stilte', groep: 'rit', naam: 'Zeggen als het lang stil blijft', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_stilte' },
    { id: 'straks', groep: 'rit', naam: 'Zeggen wat er straks komt', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_straks' },   // 678/624
    { id: 'plekken', groep: 'rit', naam: 'Toilet of eetplek noemen', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_plek_noemen' },
    { id: 'snelheid', groep: 'rit', naam: 'Snelheid op het scherm', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_snelheid' },
    { id: 'flits', groep: 'rit', naam: 'Flitspalen zeggen', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_flits' },
    { id: 'ritten', groep: 'bewaard', naam: 'Mijn ritten bewaren', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_ritten_aan' },
    { id: 'klok', groep: 'rit', naam: 'Eigen klok', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_klok' },   // 678/623: alleen lopen en fietsen
    { id: 'laagVerhalen', groep: 'kaart', naam: 'Verhalen', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_laag_verhalen' },   // 678/634
    { id: 'laagNatuur', groep: 'kaart', naam: 'Natuurgebieden', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_laag_natuur' },
    { id: 'laagWater', groep: 'kaart', naam: 'Vaarwegen en boeien', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_laag_water' },
    { id: 'laagWandel', groep: 'kaart', naam: 'Wandelpaden en knooppunten', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_laag_wandel' },
    { id: 'laagFiets', groep: 'kaart', naam: 'Fietsroutes en knooppunten', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_laag_fiets' },
    { id: 'laagMonument', groep: 'kaart', naam: 'Rijksmonumenten', begin: 'uit', mag: ['aan', 'uit'], sleutel: 'lrnieuw_laag_monument' },
    { id: 'vooraf', groep: 'bewaard', naam: 'Kaart vooraf laden', begin: 'aan', mag: ['aan', 'uit'], sleutel: 'lrnieuw_vooraf' },   // 678/616
    { id: 'stand', groep: 'scherm', naam: 'Hoe houd je de telefoon?', begin: 'vanzelf', mag: ['vanzelf', 'staand', 'liggend'], sleutel: 'lrnieuw_stand' },
    { id: 'nacht', groep: 'scherm', naam: 'Donker scherm', begin: 'vanzelf', mag: ['vanzelf', 'aan', 'uit'], sleutel: 'lrnieuw_nacht' }
  ];
  // 678/630: dezelfde vijf groepen als op het scherm (index.html, details.instelGroep)
  var GROEPEN = [{ id: 'stem', naam: 'Stem en verhalen' }, { id: 'rit', naam: 'Onderweg' }, { id: 'kaart', naam: 'De kaart' }, { id: 'scherm', naam: 'Scherm' }, { id: 'bewaard', naam: 'Bewaren en wissen' }];
  // Hoe snel: het getal gaat naar de stem van de telefoon en naar een opgenomen stem. Onder 0,8 klinkt een stem traag en
  // hapert hij op oude telefoons; boven 1,25 mis je woorden terwijl je rijdt.
  var TEMPO = { rustig: 0.85, gewoon: 1, vlot: 1.2 };
  var STEM_SLEUTEL = 'lrnieuw_stem';
  function een(id) { return LIJST.filter(function (x) { return x.id === id; })[0] || null; }
  // Wat er in de opslag stond kan van alles zijn: iets dat niet mag telt als niet gekozen.
  function schoon(id, waarde) { var x = een(id); return !x ? '' : x.mag.indexOf(waarde) >= 0 ? waarde : x.begin; }
  function tempo(waarde) { return TEMPO[schoon('tempo', waarde)]; }
  // De stemmen van dit toestel in een taal, op een vaste volgorde: eerst die op het toestel zelf (die werken zonder
  // internet), dan op naam. Dezelfde naam twee keer: een keer.
  function stemmen(alle, taal) {
    var kort = String(taal || 'nl').slice(0, 2).toLowerCase(), gezien = {};
    return (alle || []).filter(function (v) { return v && v.voiceURI && String(v.lang || '').replace('_', '-').slice(0, 2).toLowerCase() === kort; })
      .sort(function (a, b) { return (b.localService === true) - (a.localService === true) || String(a.name).localeCompare(String(b.name)); })
      .filter(function (v) { if (gezien[v.voiceURI]) return false; gezien[v.voiceURI] = 1; return true; });
  }
  // De gekozen stem, of null = de telefoon kiest zelf. Een stem die er niet meer is (een andere telefoon, een update) = null.
  function kiesStem(alle, taal, uri) { return uri ? stemmen(alle, taal).filter(function (v) { return v.voiceURI === uri; })[0] || null : null; }
  // "Microsoft Colette Online (Natural) - Dutch (Netherlands)" -> "Colette". Een naam die niets zegt wordt "Stem 2".
  function stemNaam(v, nr) {
    var n = String((v && v.name) || '').replace(/\(.*?\)/g, ' ').split(/ [-–] /)[0].replace(/\b(Microsoft|Google|Apple|Samsung|Online|Desktop|Natural|Enhanced|Premium|Compact)\b/gi, ' ').replace(/\s+/g, ' ').trim();
    if (!n || /^(nederlands|dutch|deutsch|german|english|[a-z]{2}[-_][a-z]{2}\b.*)/i.test(n)) n = 'Stem ' + nr;
    return n;
  }
  // Staat het geluid uit, dan lees je mee. Zo lang blijft een verhaal minstens staan voor het volgende komt.
  var LEES_PER_MINUUT = 160, LEES_MIN_MS = 6000;
  function leesMs(tekst) { return Math.max(LEES_MIN_MS, Math.round(String(tekst || '').split(/\s+/).filter(Boolean).length / LEES_PER_MINUUT * 60000)); }
  // Donker scherm: aan, uit, of vanzelf zodra de zon onder is (`dag` komt van de zonnestand, zonder dienst).
  function donker(waarde, dag) { var w = schoon('nacht', waarde); return w === 'aan' || (w === 'vanzelf' && !dag); }
  // Mag dit nu klinken? soort = 'verhaal', 'afslag', 'piep' of 'proef' (de proefzin: je vraagt er zelf om).
  function magKlinken(soort, stand) {
    if (soort === 'proef') return true;
    if (stand.stil) return false;
    if (soort === 'verhaal') return stand.verhalen !== 'uit';
    if (soort === 'piep') return stand.piep !== 'uit' && stand.afslagen !== 'uit';
    if (soort === 'afslag') return stand.afslagen !== 'uit';
    return true;
  }
  var api = { LIJST: LIJST, GROEPEN: GROEPEN, TEMPO: TEMPO, STEM_SLEUTEL: STEM_SLEUTEL, een: een, schoon: schoon, tempo: tempo,
    stemmen: stemmen, kiesStem: kiesStem, stemNaam: stemNaam, leesMs: leesMs, magKlinken: magKlinken, donker: donker, LEES_MIN_MS: LEES_MIN_MS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.LRInstel = api;
})(typeof window !== 'undefined' ? window : globalThis);
