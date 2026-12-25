#!/usr/bin/env python3
# DE SPRAAKDIENST -- het rekenwerk (geen netwerk, geen model, geen klok, geen opslag). Alles hier is los te toetsen.
# Afspraak: geen merk, persoon of plaats in dit bestand (het gaat mee naar de openbare site van Veronica).
import array, hashlib, hmac, re, struct, sys, unicodedata

MAX_SECONDEN = 30            # langer dan dit nemen we niet aan (een zin, geen gesprek)
MAX_WAV = 44 + 48000 * 2 * MAX_SECONDEN + 4096   # hoogstens 30 s van 48 kHz mono 16-bit
MAX_ZEG = 1200               # tekens per verzoek om iets uit te spreken
MAX_JSON = 16384


# ---------- de code en de herkomst ----------
def leid_code_af(sleutel, voor='veronica'):
    """De code van de spraakdienst komt uit de sleutel die deze computer al heeft (32 hex). Andersom kan niet: wie de spraakcode kent,
    kent de sleutel van het brein niet. Veronica en de extensie krijgen elk hun EIGEN code; die van de een werkt niet bij de ander."""
    s = str(sleutel or '').strip().lower()
    if voor not in ('veronica', 'extensie') or not re.fullmatch(r'[0-9a-f]{32}', s):
        return None
    return hmac.new(s.encode(), ('spraakdienst-1-' + voor).encode(), hashlib.sha256).hexdigest()[:32]


def code_klopt(kop, code):
    """kop = de Authorization-regel. Altijd in vaste tijd vergelijken; een lege code past nooit."""
    if not code or not re.fullmatch(r'[0-9a-f]{32}', str(code)):
        return False
    m = re.fullmatch(r'Bearer ([0-9a-f]{32})', str(kop or '').strip())
    return bool(m) and hmac.compare_digest(m.group(1), str(code))


def herkomst_van(bron):
    """Van het adres van de site (https://naam.voorbeeld/map/...) naar de herkomst zoals de browser hem stuurt."""
    m = re.match(r'^(https://[a-z0-9.-]+(?::\d+)?)(?:/|$)', str(bron or '').strip().lower())
    return m.group(1) if m else None


def wie_is(origin, toegestaan):
    """'veronica' (precies de herkomst van de eigen site), 'extensie' (een Chrome-extensie; welke dat is zegt zijn eigen code) of None.
    Een verzoek zonder Origin of van een andere site komt er nooit in, ook niet met een goede code."""
    o = str(origin or '').strip().lower()
    if o and o in {str(x).lower() for x in toegestaan if x}:
        return 'veronica'
    if re.fullmatch(r'chrome-extension://[a-p]{32}', o):
        return 'extensie'
    return None


def host_mag(host, poort, console=8765):
    """Tegen DNS-rebinding: de naam waarmee we aangesproken worden moet die van deze computer zelf zijn. De console op dezelfde computer
    geeft kleine verzoeken door en laat zijn eigen Host staan."""
    h = str(host or '').strip().lower()
    return h in {f'{n}:{p}' for n in ('127.0.0.1', 'localhost', 'penguin.linux.test') for p in (poort, console)}


# ---------- geluid ----------
class GeenGeluid(ValueError):
    pass


def lees_wav(b):
    """PCM16 WAV -> (samples als floats, rate). Meer kanalen worden samengenomen. Alles wat niet klopt = GeenGeluid."""
    if len(b) < 44 or b[:4] != b'RIFF' or b[8:12] != b'WAVE':
        raise GeenGeluid('geen WAV')
    i, fmt, data = 12, None, None
    while i + 8 <= len(b):
        naam, groot = b[i:i + 4], struct.unpack('<I', b[i + 4:i + 8])[0]
        stuk = b[i + 8:i + 8 + groot]
        if naam == b'fmt ':
            if len(stuk) < 16:
                raise GeenGeluid('kapotte kop')
            fmt = struct.unpack('<HHIIHH', stuk[:16])
        elif naam == b'data':
            data = stuk
            break
        i += 8 + groot + (groot & 1)
    if not fmt or data is None:
        raise GeenGeluid('geen geluid in de WAV')
    soort, kanalen, rate, _, _, bits = fmt
    if soort not in (1, 0xFFFE) or bits != 16 or not 1 <= kanalen <= 2 or not 8000 <= rate <= 48000:
        raise GeenGeluid('alleen 16-bit PCM van 8 tot 48 kHz')
    a = array.array('h')
    a.frombytes(data[:len(data) // (2 * kanalen) * (2 * kanalen)])
    if sys.byteorder == 'big':
        a.byteswap()
    n = len(a) // kanalen
    if n == 0:
        raise GeenGeluid('leeg')
    if n > MAX_SECONDEN * rate:
        raise GeenGeluid('te lang')
    if kanalen == 2:
        return [(a[2 * k] + a[2 * k + 1]) / 65536.0 for k in range(n)], rate
    return [x / 32768.0 for x in a], rate


def maak_wav(samples, rate):
    a = array.array('h', (max(-32768, min(32767, int(round(x * 32767)))) for x in samples))
    if sys.byteorder == 'big':
        a.byteswap()
    d = a.tobytes()
    return b'RIFF' + struct.pack('<I', 36 + len(d)) + b'WAVEfmt ' + struct.pack('<IHHIIHH', 16, 1, 1, rate, rate * 2, 2, 16) + b'data' + struct.pack('<I', len(d)) + d


# ---------- tekst ----------
EEN = ['nul', 'een', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf', 'twaalf', 'dertien', 'veertien', 'vijftien',
       'zestien', 'zeventien', 'achttien', 'negentien']
TIEN = ['', '', 'twintig', 'dertig', 'veertig', 'vijftig', 'zestig', 'zeventig', 'tachtig', 'negentig']


def getal_woord(n):
    if n < 20:
        return EEN[n]
    if n < 100:
        t, e = divmod(n, 10)
        return TIEN[t] if not e else EEN[e] + ('en') + TIEN[t]
    if n < 1000:
        h, r = divmod(n, 100)
        return ('' if h == 1 else EEN[h]) + 'honderd' + (getal_woord(r) if r else '')
    if n < 10000:
        d, r = divmod(n, 1000)
        return ('' if d == 1 else EEN[d]) + 'duizend' + (getal_woord(r) if r else '')
    return str(n)


def kaal(t):
    """Voor het vergelijken: kleine letters, geen accenten of leestekens, cijfers als woorden, hey/he gelijk."""
    s = unicodedata.normalize('NFD', str(t or '').lower())
    s = ''.join(c for c in s if not unicodedata.combining(c))
    s = re.sub(r'\d+', lambda m: ' ' + getal_woord(int(m.group(0))) + ' ' if len(m.group(0)) < 5 else m.group(0), s)
    s = re.sub(r"[^a-z0-9]+", ' ', s)
    s = re.sub(r'\b(hey|hee|hei)\b', 'he', s)
    return s.split()


def woordfouten(waar, gehoord):
    """(aantal fouten, aantal woorden in de echte zin): vervangen, weggelaten en erbij, zoals gewoonlijk."""
    a, b = kaal(waar), kaal(gehoord)
    v = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        w = [i]
        for j, y in enumerate(b, 1):
            w.append(min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (x != y)))
        v = w
    return v[len(b)], len(a)


def zin_goed(waar, gehoord):
    """Een zin telt als GOED met hoogstens een fout woord op de acht (een korte zin moet dus helemaal goed zijn)."""
    f, n = woordfouten(waar, gehoord)
    return f <= n // 8


# ---------- onze eigen woorden ----------
# De verstaander kent onze namen en vakwoorden niet en schrijft ze zoals hij ze hoort ("Voor Ronika", "Clouden", "het panzer", "telefoon
# zwakker"). Alleen wat ECHT zo gehoord is (gemeten met computerstemmen) en in gewoon Nederlands niet voorkomt; geen gewone woorden raden.
NAMEN = [('Veronica', 'veronika', 2), ('Claude', 'klod', 1), ('Jarvis', 'jarvis', 1)]
# Na een naam is het een opdracht, geen vertelling: "Claude, leest het antwoord voor" was "lees". Niet als de zin een vraag is.
GEBIEDEND = {'maakt': 'maak', 'maakte': 'maak', 'leest': 'lees', 'zette': 'zet', 'zetten': 'zet', 'gaat': 'ga', 'gaan': 'ga', 'zoekt': 'zoek', 'zoeken': 'zoek',
             'draait': 'draai', 'legt': 'leg', 'stopt': 'stop', 'noteert': 'noteer', 'nootteer': 'noteer', 'opent': 'open', 'stuurt': 'stuur', 'schrijft': 'schrijf',
             'geeft': 'geef', 'laat': 'laat', 'kijkt': 'kijk', 'zegt': 'zeg', 'roept': 'roep'}
AANLOOP = {'he', 'hey', 'hee', 'hei', 'hoi', 'ok', 'oke', 'okay', 'hallo'}
HUISWOORDEN = [
    (re.compile(r'\bpan(?:t?z|s)z?e[rn]\b', re.I), 'pantser'),
    (re.compile(r'\bpans (?=ervoor\b)', re.I), 'pantser '),
    (re.compile(r'\btelefoon ?s?z[wv][ao]kker\b', re.I), 'telefoons wakker'),
    (re.compile(r'\bz[ei]t de (?:la(?:t|d|dd)er|ladera|laad er) ?(aan|uit)(?=[.!?]*$)', re.I), r'zet de lader \1'),
    (re.compile(r'\bz[ei]t de (?:lader|nader|later)(?:aan|aal|a)\b(?! )', re.I), 'zet de lader aan'),
    (re.compile(r'\bladeruit\b', re.I), 'lader uit'),
    (re.compile(r'\bzit de ventilator (aan|uit)\b', re.I), r'zet de ventilator \1'),
    (re.compile(r'\b(lees het) (?:lo\w{0,4}boek|loop ook) (voor)\b', re.I), r'\1 logboek \2'),
    (re.compile(r'\bventilator ?aan\b', re.I), 'ventilator aan'),
    (re.compile(r'\bopenpunten\b', re.I), 'open punten'),
]


def klank(w):
    s = ''.join(c for c in unicodedata.normalize('NFD', str(w).lower()) if 'a' <= c <= 'z')
    s = s.replace('ph', 'f').replace('c', 'k').replace('w', 'v').replace('f', 'v').replace('y', 'i')
    s = re.sub(r'au|ou|oa|oo', 'o', s)
    return re.sub(r'(.)\1+', r'\1', s)


def afstand(a, b):
    v = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        w = [i]
        for j, y in enumerate(b, 1):
            w.append(min(v[j] + 1, w[j - 1] + 1, v[j - 1] + (x != y)))
        v = w
    return v[-1]


# Een kort woord komt soms in cyrillisch schrift terug ("Штуп алыш" = "stop alles"). Terug naar onze letters; andere schriften zijn ruis.
CYR = dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя', ['a', 'b', 'v', 'g', 'd', 'e', 'e', 'zj', 'z', 'i', 'j', 'k', 'l', 'm', 'n', 'o', 'p', 'r', 's', 't', 'oe', 'f', 'g', 'ts',
                                                  'tsj', 'sj', 'sj', '', 'i', '', 'e', 'joe', 'ja']))


def onze_letters(t):
    if not re.search(r'[\u0400-\u04ff]', t):
        return t if re.search(r'[A-Za-z0-9\u00c0-\u024f]', t) else ''
    t = ''.join(CYR.get(c, c) for c in t.lower())
    if re.match(r'^s(j|t)?t(o|oe)p,? ?[ap]\w*(sj|zj|s)\b', t):
        return 'Stop alles.'
    return t


def naam_vooraan(woorden):
    """(naam, aantal woorden) als de zin met een van onze namen begint, hoe hij ook geschreven is; anders (None, 0)."""
    for n in (1, 2, 3):
        if n > len(woorden):
            break
        k = klank(''.join(woorden[:n]))
        for naam, doel, ruim in NAMEN:
            if doel == 'klod':
                # Claude, Klaude, Clouden, Cloude, Glaude, Cloud, Klaut
                if n == 1 and re.fullmatch(r'[kg]lo[dt](?:e|en|er)?', k):
                    return naam, 1
            elif doel == 'jarvis':
                if n == 1 and (k == 'jarvis' or (k[:1] == 'j' and k[-1:] == 's' and 5 <= len(k) <= 7 and afstand(k, doel) <= ruim)):
                    return naam, 1
            elif not (n > 1 and klank(woorden[n - 1]) in ('monika', 'veronik')) and k[:1] == 'v' and k[-2:] in ('ka', 'ga') and abs(len(k) - 8) <= 2 and afstand(k, doel) <= ruim:
                return naam, n
    return None, 0


def verbeter(tekst):
    """De namen en eigen woorden goed schrijven. Verandert nooit iets anders."""
    t = re.sub(r'\s+', ' ', onze_letters(str(tekst or ''))).strip()
    if not t:
        return ''
    woorden = t.split(' ')
    i = 1 if len(woorden) > 1 and klank(woorden[0]) in {klank(a) for a in AANLOOP} else 0
    naam, n = naam_vooraan(woorden[i:])
    if naam:
        rest = woorden[i + n:]
        if len(rest) > 1 and not t.endswith('?'):
            rest = [GEBIEDEND.get(rest[0].lower(), rest[0])] + rest[1:]
        komma = ',' if rest else (re.search(r'[.!?]$', woorden[i + n - 1]) or [''])[0]
        woorden = woorden[:i] + [naam + komma] + rest
    t = ' '.join(woorden)
    for patroon, goed in HUISWOORDEN:
        t = patroon.sub(goed, t)
    return t


WOORD_WEG = re.compile(r'[\x00-\x08\x0b-\x1f\x7f]')


def schone_zeg(t):
    s = WOORD_WEG.sub(' ', str(t if t is not None else '')).strip()
    return re.sub(r'\s+', ' ', s)[:MAX_ZEG]


# ---------- wakker worden ----------
# Twee wegen, een van de twee is genoeg: de naam staat vooraan in de tekst (hoe hij ook geschreven is), of het wekmodel hoorde hem in het
# GELUID en de tekst begint met iets dat er ruwweg op lijkt ("Formica", "De Ronica", "Plauwen"). Het wekmodel ALLEEN is niet genoeg: in
# gewone spraak van anderen sloeg het zo'n dertig keer per uur aan (gemeten); met die tweede blik erbij bijna nooit.
WEK_ZEKER = 0.9


def lijkt_ruwweg(naam, woorden):
    if not woorden:
        return False
    if naam == 'Veronica':
        k = [klank(''.join(woorden[:n])) for n in (1, 2, 3) if n <= len(woorden)]
        return any(5 <= len(x) <= 11 and (afstand(x, 'veronika') <= 3 or afstand(x[-6:], 'ronika') <= 1) for x in k)
    if naam == 'Claude':
        return bool(re.fullmatch(r'[kgpbvt]?lo?u?i?[dtv]\w{0,2}', klank(woorden[0])))
    return False


def zonder_aanloop(woorden):
    return 1 if len(woorden) > 1 and klank(woorden[0]) in {klank(a) for a in AANLOOP} else 0


def wek_besluit(tekst, scores=None):
    w = str(tekst or '').split()
    i = zonder_aanloop(w)
    naam, n = naam_vooraan(w[i:])
    if naam:
        return {'naam': naam, 'rest': ' '.join(w[i + n:]), 'bron': 'tekst'}
    if scores:
        beste = max(scores, key=lambda k: scores[k])
        if scores[beste] >= WEK_ZEKER and lijkt_ruwweg(beste, w[i:]):
            # hoeveel woorden waren de naam? het eerste (na een aanloop); een los "de" of "voor" ervoor hoort erbij
            j = i + (2 if len(w) > i + 1 and w[i].lower() in ('de', 'voor', 'for', 'ver', 'vo') else 1)
            return {'naam': beste, 'rest': ' '.join(w[j:]), 'bron': 'geluid', 'score': round(float(scores[beste]), 2)}
    return None


# ---------- de proef van twintig zinnen ----------
def proef_samen(regels, totaal):
    def deel(rs, f, ms):
        if not rs:
            return None
        t = sorted(x for x in (ms(r) for r in rs) if isinstance(x, (int, float)))
        fout, woorden = sum(f(r)['fout'] for r in rs), sum(r['woorden'] for r in rs)
        return {'zinnen': len(rs), 'goed': sum(1 for r in rs if f(r)['goed']), 'woordfouten': round(100 * fout / max(1, woorden), 1),
                'ms_midden': t[len(t) // 2] if t else None, 'ms_langste': t[-1] if t else None}
    roep = [r for r in regels if wek_besluit(r.get('waar'))]      # alleen zinnen die met een van de namen beginnen
    br = [r for r in regels if r.get('browser')]
    dienst = deel(regels, lambda r: r, lambda r: r.get('ms'))
    klaar = len(regels) >= totaal
    return {'klaar': klaar, 'totaal': totaal, 'dienst': dienst, 'browser': deel(br, lambda r: r['browser'], lambda r: r['browser'].get('ms')),
            'wakker': {'goed': sum(1 for r in roep if r.get('wek')), 'van': len(roep)},
            'norm': bool(klaar and dienst['goed'] >= 18 * totaal / 20 and (dienst['ms_langste'] or 0) <= 1500), 'regels': regels}
