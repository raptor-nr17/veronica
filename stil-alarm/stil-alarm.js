// stil-alarm.js -- 678/509 (21 dec): slaat alarm als status.md op de meldtak twintig minuten niet is bijgewerkt.
// Draait als GitHub-workflow op de openbare repo van de site (gratis), dus OOK als de Chromebook slaapt of Linux uit staat -- dan kan niets
// op de Chromebook zelf nog alarm slaan. Het alarm komt als een regel in porren.md op dezelfde meldtak (daar kijkt Claude), een keer per
// stilte. Zodra ARTEMIS weer draait schrijft hij porren.md zelf opnieuw en zet hij in status.md waarom het stil was (stilte_tik).
// Alleen lezen en die ene regel schrijven: geen adressen, geen namen, nooit main.
'use strict';
const MARK = '(stil-alarm)';
function tijdNL(ms) {
  const d = new Date(ms), p = Object.fromEntries(new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(d).map((x) => [x.type, x.value]));
  return { dag: p.day + '-' + p.month, klok: p.hour + ':' + p.minute };
}
// wat er moet gebeuren: { actie: 'niets' | 'schrijf', tekst?, minuten }
function besluit(laatsteMs, nuMs, porren, stilMin) {
  const min = Math.floor((nuMs - laatsteMs) / 60000);
  if (min < stilMin) return { actie: 'niets', minuten: min };
  const l = tijdNL(laatsteMs), n = tijdNL(nuMs), sleutel = MARK + ' sinds ' + l.dag + ' ' + l.klok;
  if ((porren || '').includes(sleutel)) return { actie: 'niets', minuten: min };   // deze stilte is al gemeld
  const regel = '- ' + n.dag + ' ' + n.klok + ' ' + sleutel + ': status.md is al ' + min + ' minuten niet bijgewerkt. De Chromebook slaapt, Linux staat uit, of ARTEMIS is gestopt. Zodra Linux weer draait start ARTEMIS vanzelf en zet hij in status.md waarom het stil was.';
  let regels = String(porren || '').split('\n');
  if (!/^# /.test(regels[0] || '')) regels = ['# Por van de waakhond', '', 'Gemaakt ' + n.dag + ' ' + n.klok + '. Kijk in status.md voor de hele stand.', ''];
  const kop = regels.filter((r) => !r.startsWith('- ')), oud = regels.filter((r) => r.startsWith('- '));
  const tekst = kop.join('\n').replace(/\n+$/, '') + '\n\n' + [...oud, regel].slice(-10).join('\n') + '\n';
  return { actie: 'schrijf', tekst, minuten: min };
}
async function kijk(o) {
  const api = (o.api || 'https://api.github.com').replace(/\/$/, ''), f = o.fetch || fetch, tak = o.tak || 'status';
  const kop = { Authorization: 'Bearer ' + o.token, Accept: 'application/vnd.github+json', 'User-Agent': 'stil-alarm' };
  const vraag = async (methode, pad, lijf) => { const r = await f(api + pad, { method: methode, headers: lijf ? Object.assign({ 'Content-Type': 'application/json' }, kop) : kop, body: lijf ? JSON.stringify(lijf) : undefined }); return { status: r.status, json: r.status === 204 ? {} : await r.json().catch(() => ({})) }; };
  const c = await vraag('GET', '/repos/' + o.repo + '/commits?sha=' + tak + '&path=status.md&per_page=1');
  const d = c.status === 200 && Array.isArray(c.json) && c.json[0] && c.json[0].commit && c.json[0].commit.committer && c.json[0].commit.committer.date;
  if (!d) return { actie: 'niets', reden: 'status.md niet gevonden (' + c.status + ')' };
  const p = await vraag('GET', '/repos/' + o.repo + '/contents/porren.md?ref=' + tak);
  const porren = p.status === 200 && p.json.content ? Buffer.from(p.json.content, 'base64').toString('utf8') : '';
  const b = besluit(Date.parse(d), o.nu || Date.now(), porren, o.stilMin || 20);
  if (b.actie !== 'schrijf') return b;
  const lijf = { message: 'stil-alarm: status.md ' + b.minuten + ' min stil', content: Buffer.from(b.tekst, 'utf8').toString('base64'), branch: tak };
  if (p.status === 200 && p.json.sha) lijf.sha = p.json.sha;
  const w = await vraag('PUT', '/repos/' + o.repo + '/contents/porren.md', lijf);
  return Object.assign(b, { geschreven: w.status === 200 || w.status === 201, status: w.status });
}
module.exports = { besluit, kijk, MARK };
if (require.main === module) {
  kijk({ token: process.env.GITHUB_TOKEN, repo: process.env.GITHUB_REPOSITORY, api: process.env.GITHUB_API_URL, tak: process.env.MELD_TAK || 'status', stilMin: +(process.env.STIL_MIN || 20) })
    .then((u) => { console.log(JSON.stringify({ actie: u.actie, minuten: u.minuten, geschreven: u.geschreven, reden: u.reden })); })
    .catch((e) => { console.log('stil-alarm: ' + String(e && e.message || e).slice(0, 200)); });
}
