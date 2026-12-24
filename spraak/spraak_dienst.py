#!/usr/bin/env python3
# DE SPRAAKDIENST: verstaan (Parakeet), praten (Piper) en wakker worden (een klein eigen wekmodel), helemaal op deze computer.
#
#   * luistert ALLEEN op 127.0.0.1. De console op dezelfde computer geeft /spraak/* door (Chrome bereikt Linux op ChromeOS zo);
#   * elk verzoek heeft een code nodig EN een bekende herkomst (de Veronica-pagina of de eigen extensie, elk met een eigen code);
#   * geluid en tekst komen nooit in een logboek. Alleen de proef van twintig zinnen bewaart opnames, op verzoek, in een map die
#     alleen de eigenaar kan lezen, met een knop om ze te wissen;
#   * een model wordt pas geladen als het nodig is en gaat na een kwartier rust weer uit het geheugen.
# Afspraak: geen merk, persoon of plaats in dit bestand (het gaat mee naar de openbare site van Veronica).
import ctypes, gc, json, os, re, shutil, subprocess, sys, threading, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import spraak_kern as K

VERSIE = '1'
POORT = 8771
RUST_S = 900                 # na een kwartier zonder vraag gaan de modellen uit het geheugen
MIN_VRIJ_MB = 1400           # het luistermodel neemt ongeveer 950 MB; blijft er te weinig over, dan zeggen we dat (de browser neemt het over)
TIJD_S = 15                  # zo lang mag een verzoek over het netwerk doen
WACHT_S = 8                  # zo lang wacht een verzoek op zijn beurt (een tegelijk per model)
FOUT_MAX, FOUT_S = 10, 60    # tien verkeerde codes in een minuut = een minuut dicht
MAX_TEGELIJK = 8
ZINNEN = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zinnen.json')


def vrij_mb():
    try:
        with open('/proc/meminfo') as fh:
            m = {r.split(':')[0]: int(r.split()[1]) // 1024 for r in fh if ':' in r}
        return m.get('MemAvailable'), m.get('MemTotal')
    except Exception:
        return None, None


def eigen_mb():
    try:
        with open('/proc/self/status') as fh:
            return next(int(r.split()[1]) // 1024 for r in fh if r.startswith('VmRSS'))
    except Exception:
        return None


class TeVol(Exception):
    pass


class Modellen:
    """De echte modellen. Een toets geeft een eigen klasse met dezelfde drie functies (zie check_spraak_dienst)."""
    def __init__(self, mapje, stem='nathalie', draden=None):
        self.map, self.stem = mapje, stem
        self.draden = draden or max(1, min(2, os.cpu_count() or 1))   # gemeten: vier draden is niet sneller dan twee
        self._oor = self._mond = self._wek = None
        self.stem_id = {'nathalie': 'nl_BE-nathalie-medium', 'alex': 'nl_NL-alex-medium', 'rdh': 'nl_BE-rdh-medium'}.get(stem, 'nl_BE-nathalie-medium')

    def pad(self, *d):
        return os.path.join(self.map, *d)

    def is_er(self):
        return {'verstaan': os.path.exists(self.pad('parakeet', 'encoder.int8.onnx')), 'stem': os.path.exists(self.pad('stem', self.stem_id + '.onnx')),
                'wek': os.path.exists(self.pad('wek', 'embedding_model.onnx'))}

    def geladen(self):
        return {'verstaan': self._oor is not None, 'stem': self._mond is not None, 'wek': self._wek is not None}

    def oor(self):
        if self._oor is None:
            vrij, _ = vrij_mb()
            if vrij is not None and vrij < MIN_VRIJ_MB:
                raise TeVol(f'te weinig geheugen vrij: {vrij} MB, nodig {MIN_VRIJ_MB} MB')
            import sherpa_onnx
            p = lambda n: self.pad('parakeet', n)
            self._oor = sherpa_onnx.OfflineRecognizer.from_transducer(encoder=p('encoder.int8.onnx'), decoder=p('decoder.int8.onnx'),
                                                                     joiner=p('joiner.int8.onnx'), tokens=p('tokens.txt'),
                                                                     num_threads=self.draden, model_type='nemo_transducer')
        return self._oor

    def versta(self, samples, rate):
        import numpy as np
        x = np.asarray(samples, dtype='float32')
        top = float(np.abs(x).max()) if len(x) else 0.0
        if top > 0:                               # heel zacht geluid verstaat het model slecht: naar een vaste sterkte
            x = x * min(0.6 / top, 20.0)
        o = self.oor()
        s = o.create_stream()
        s.accept_waveform(rate, x)
        o.decode_stream(s)
        return s.result.text

    def mond(self):
        if self._mond is None:
            import sherpa_onnx
            p = lambda n: self.pad('stem', n)
            v = sherpa_onnx.OfflineTtsVitsModelConfig(model=p(self.stem_id + '.onnx'), tokens=p('tokens.txt'), data_dir=p('espeak-ng-data'))
            self._mond = sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(vits=v, num_threads=self.draden)))
        return self._mond

    def zeg(self, tekst, tempo):
        a = self.mond().generate(tekst, sid=0, speed=tempo)
        return a.samples, a.sample_rate

    def wek(self, samples, rate):
        if not self.is_er()['wek']:
            return None
        if self._wek is None:
            import spraak_wek
            self._wek = spraak_wek.Wekker(self.pad('wek'))
        return self._wek.scores(samples, rate)

    def los(self):
        self._oor = self._mond = self._wek = None
        gc.collect()
        try:
            ctypes.CDLL('libc.so.6').malloc_trim(0)
        except Exception:
            pass


class Dienst:
    def __init__(self, rek, modellen, poort=POORT, klok=time.time):
        self.rek, self.m, self.poort, self.klok = rek, modellen, poort, klok
        self.slot_oor, self.slot_mond, self.slot_wek = threading.Lock(), threading.Lock(), threading.Lock()
        self.laatst, self.fout, self.vast = klok(), [], threading.Lock()
        self.tel = {'verstaan': 0, 'gezegd': 0, 'laatste_ms': None}
        self.proefmap = os.path.join(rek, 'spraak', 'proef')

    def lees(self, naam):
        try:
            with open(os.path.join(self.rek, naam), encoding='utf-8') as fh:
                return fh.read().strip()
        except Exception:
            return ''

    def code(self, voor):
        return K.leid_code_af(self.lees('brein-sleutel'), voor)

    def herkomst(self):
        return [x for x in [K.herkomst_van(self.lees('bron'))] if x]

    # -> (status, wie). De volgorde: eerst de naam van de computer, dan de herkomst, dan de rem, dan de code.
    def mag(self, host, origin, kop):
        if not K.host_mag(host, self.poort):
            return 403, None
        wie = K.wie_is(origin, self.herkomst())
        if not wie:
            return 403, None
        nu = self.klok()
        with self.vast:
            self.fout = [t for t in self.fout if nu - t < FOUT_S]
            if len(self.fout) >= FOUT_MAX:
                return 429, None
            if not K.code_klopt(kop, self.code(wie)):
                self.fout.append(nu)
                return 401, None
        self.laatst = nu
        return 200, wie

    def _om_de_beurt(self, slot, werk):
        if not slot.acquire(timeout=WACHT_S):
            raise TimeoutError()
        try:
            return werk()
        finally:
            slot.release()

    def versta(self, b, wek):
        samples, rate = K.lees_wav(b)
        t0 = time.time()
        uit = {}
        if wek:
            sc = None
            try:
                sc = self._om_de_beurt(self.slot_wek, lambda: self.m.wek(samples, rate))
            except TimeoutError:
                raise
            except Exception:
                sc = None                      # zonder wekmodel blijft de naam in de tekst over
            uit['wek_ms'] = round((time.time() - t0) * 1000)
        ruw = self._om_de_beurt(self.slot_oor, lambda: self.m.versta(samples, rate))
        ms = round((time.time() - t0) * 1000)
        tekst = K.verbeter(ruw)
        uit.update(tekst=tekst, ms=ms, sec=round(len(samples) / rate, 1))
        if wek:
            uit['wek'] = K.wek_besluit(tekst, sc)
        self.tel['verstaan'] += 1
        self.tel['laatste_ms'] = ms
        self.laatst = self.klok()
        return uit

    def zeg(self, tekst, tempo):
        t = K.schone_zeg(tekst)
        if not t:
            raise K.GeenGeluid('geen tekst')
        s, rate = self._om_de_beurt(self.slot_mond, lambda: self.m.zeg(t, max(0.6, min(1.6, float(tempo or 1.0)))))
        self.tel['gezegd'] += 1
        self.laatst = self.klok()
        return K.maak_wav(s, rate)

    def warm(self):
        """Alvast laden, zodat de eerste zin niet op het laden wacht."""
        fout = None
        try:
            self._om_de_beurt(self.slot_oor, self.m.oor)
        except TeVol as e:
            fout = str(e)
        self._om_de_beurt(self.slot_mond, self.m.mond)
        self.laatst = self.klok()
        return fout

    def ruim_op(self):
        if self.klok() - self.laatst < RUST_S or not any(self.m.geladen().values()):
            return False
        sl = [s for s in (self.slot_oor, self.slot_mond, self.slot_wek) if s.acquire(blocking=False)]
        try:
            if len(sl) == 3:
                self.m.los()
                return True
            return False
        finally:
            for s in sl:
                s.release()

    def stand(self):
        vrij, totaal = vrij_mb()
        return {'versie': VERSIE, 'er': self.m.is_er(), 'geladen': self.m.geladen(), 'stem': getattr(self.m, 'stem', None), 'draden': getattr(self.m, 'draden', None),
                'kernen': os.cpu_count(), 'geheugen_mb': totaal, 'vrij_mb': vrij, 'dienst_mb': eigen_mb(), 'tel': self.tel}

    # ---- de proef van twintig zinnen ----
    def proef_zinnen(self):
        with open(ZINNEN, encoding='utf-8') as fh:
            return json.load(fh)['zinnen']

    def proef_opname(self, nr, b):
        z = next((z for z in self.proef_zinnen() if z['nr'] == nr), None)
        if z is None:
            raise K.GeenGeluid('onbekende zin')
        r = self.versta(b, True)
        os.makedirs(self.proefmap, mode=0o700, exist_ok=True)
        os.chmod(self.proefmap, 0o700)
        self._schrijf(f'{nr:02d}.wav', b)
        f, n = K.woordfouten(z['tekst'], r['tekst'])
        regel = {'nr': nr, 'soort': z['soort'], 'waar': z['tekst'], 'dienst': r['tekst'], 'ms': r['ms'], 'wek': r['wek'], 'fout': f, 'woorden': n, 'goed': K.zin_goed(z['tekst'], r['tekst'])}
        self._bewaar([x for x in self.proef_regels() if x['nr'] != nr] + [regel])
        return regel

    def proef_browser(self, nr, tekst, ms):
        """Wat het luistermodel in de browser van DEZELFDE opname maakte: naast de regel van de dienst."""
        alles = self.proef_regels()
        r = next((x for x in alles if x['nr'] == nr), None)
        if r is None or not isinstance(tekst, str):
            raise K.GeenGeluid('die zin is nog niet ingesproken')
        t = tekst[:400]
        r['browser'] = {'tekst': t, 'ms': ms if isinstance(ms, (int, float)) else None, 'fout': K.woordfouten(r['waar'], t)[0], 'goed': K.zin_goed(r['waar'], t)}
        self._bewaar(alles)
        return r

    def _bewaar(self, alles):
        self._schrijf('uitslag.json', json.dumps(sorted(alles, key=lambda x: x['nr']), ensure_ascii=False).encode())

    def _schrijf(self, naam, b):
        doel = os.path.join(self.proefmap, naam)
        fd = os.open(doel + '.deel', os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, 'wb') as fh:
            fh.write(b)
        os.replace(doel + '.deel', doel)

    def proef_regels(self):
        try:
            with open(os.path.join(self.proefmap, 'uitslag.json'), encoding='utf-8') as fh:
                return json.load(fh)
        except Exception:
            return []

    def proef_uitslag(self):
        return K.proef_samen(self.proef_regels(), len(self.proef_zinnen()))

    def proef_weg(self):
        shutil.rmtree(self.proefmap, ignore_errors=True)

    def microfoon(self):
        """Krijgt Linux zelf de microfoon? Alleen kijken en een seconde luisteren; het geluid zelf gaat meteen weg, alleen de sterkte blijft."""
        if not os.path.isdir('/dev/snd') or not any(n.endswith('c') and n.startswith('pcm') for n in os.listdir('/dev/snd')):
            return {'linux_microfoon': False, 'reden': 'Linux heeft geen microfoon (dat is niet nodig: Chrome neemt op)'}
        if not shutil.which('arecord'):
            return {'linux_microfoon': None, 'reden': 'er is een geluidsapparaat, maar arecord ontbreekt om te luisteren'}
        try:
            r = subprocess.run(['arecord', '-q', '-d', '1', '-f', 'S16_LE', '-r', '16000', '-c', '1', '-t', 'wav', '-'], capture_output=True, timeout=6)
            s, _ = K.lees_wav(r.stdout)
            top = max((abs(x) for x in s), default=0)
            return {'linux_microfoon': top > 0.001, 'reden': 'Linux hoort geluid' if top > 0.001 else 'Linux hoort alleen stilte (de schakelaar in ChromeOS staat uit)'}
        except Exception:
            return {'linux_microfoon': False, 'reden': 'opnemen in Linux lukte niet'}


def maak_handler(d):
    beurten = threading.BoundedSemaphore(MAX_TEGELIJK)

    class H(BaseHTTPRequestHandler):
        protocol_version = 'HTTP/1.1'
        server_version, sys_version = 'spraak', ''
        timeout = TIJD_S

        def log_message(self, *a):
            pass                                # nooit iets over een verzoek in een logboek

        def _kop(self, code, soort, n):
            self.send_response(code)
            o = self.headers.get('Origin')
            if K.wie_is(o, d.herkomst()):        # nooit *, en nooit een vreemde herkomst terugzeggen
                self.send_header('Access-Control-Allow-Origin', o)
            self.send_header('Vary', 'Origin')
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            if soort:
                self.send_header('Content-Type', soort)
            self.send_header('Content-Length', str(n))
            self.send_header('Connection', 'close')
            self.close_connection = True

        def _json(self, code, o):
            b = json.dumps(o, ensure_ascii=False).encode()
            self._kop(code, 'application/json; charset=utf-8', len(b))
            self.end_headers()
            self.wfile.write(b)

        def do_OPTIONS(self):
            goed = K.host_mag(self.headers.get('Host'), d.poort) and K.wie_is(self.headers.get('Origin'), d.herkomst())
            self._kop(204 if goed else 403, None, 0)
            if goed:
                self.send_header('Access-Control-Allow-Methods', 'POST')
                self.send_header('Access-Control-Allow-Headers', 'Authorization, Content-Type')
                self.send_header('Access-Control-Max-Age', '600')
                if self.headers.get('Access-Control-Request-Private-Network') == 'true':
                    self.send_header('Access-Control-Allow-Private-Network', 'true')
            self.end_headers()

        def do_GET(self):
            self._json(405, {'fout': 'alleen POST'})

        def do_POST(self):
            u = urlparse(self.path)
            code, _wie = d.mag(self.headers.get('Host'), self.headers.get('Origin'), self.headers.get('Authorization'))
            if code != 200:
                return self._json(code, {'fout': {401: 'verkeerde code', 403: 'niet vanaf hier', 429: 'te vaak een verkeerde code'}[code]})
            wat = u.path[len('/spraak/'):] if u.path.startswith('/spraak/') else ''
            geluid = wat in ('versta', 'proef')
            grens = K.MAX_WAV if geluid else K.MAX_JSON
            try:
                n = int(self.headers.get('Content-Length', ''))
            except ValueError:
                return self._json(411, {'fout': 'lengte ontbreekt'})
            if n < 0 or n > grens:
                return self._json(413, {'fout': 'te groot'})
            if not beurten.acquire(blocking=False):
                return self._json(503, {'fout': 'te druk'})
            try:
                b = self.rfile.read(n) if n else b''
                if len(b) != n:
                    return self._json(400, {'fout': 'afgebroken'})
                self._doe(wat, parse_qs(u.query), b)
            except (TimeoutError, OSError):
                self._json(503, {'fout': 'te druk'})
            except TeVol as e:
                self._json(507, {'fout': str(e)})
            except (K.GeenGeluid, ValueError, KeyError, TypeError):
                self._json(400, {'fout': 'dit verzoek klopt niet'})
            except Exception as e:               # alleen de SOORT fout, nooit de inhoud
                print('fout bij', wat if wat.isalpha() else '?', type(e).__name__, flush=True)
                self._json(500, {'fout': 'het lukte niet'})
            finally:
                beurten.release()

        def _doe(self, wat, q, b):
            if wat == 'versta':
                return self._json(200, d.versta(b, q.get('wek') == ['1']))
            if wat == 'proef':
                return self._json(200, d.proef_opname(int(q['nr'][0]), b))
            o = json.loads(b.decode('utf-8')) if b else {}
            if not isinstance(o, dict):
                raise ValueError()
            if wat == 'zeg':
                w = d.zeg(o.get('tekst'), o.get('tempo'))
                self._kop(200, 'audio/wav', len(w))
                self.end_headers()
                return self.wfile.write(w)
            if wat == 'stand':
                return self._json(200, d.stand())
            if wat == 'warm':
                return self._json(200, {'fout': d.warm(), **d.stand()})
            if wat == 'zinnen':
                return self._json(200, {'zinnen': d.proef_zinnen()})
            if wat == 'proef-browser':
                return self._json(200, d.proef_browser(int(o['nr']), o.get('tekst'), o.get('ms')))
            if wat == 'uitslag':
                return self._json(200, {**d.proef_uitslag(), 'computer': d.stand()})
            if wat == 'microfoon':
                return self._json(200, d.microfoon())
            if wat == 'proef-weg':
                d.proef_weg()
                return self._json(200, {'ok': True})
            self._json(404, {'fout': 'bestaat niet'})

    return H


def schrijf_lokaal(d, mapje):
    """De extensie leest haar adres en haar eigen code uit haar eigen map; die map wordt bij een nieuwe versie leeggemaakt, dus zetten we het terug."""
    code = d.code('extensie')
    if not code or not os.path.exists(os.path.join(mapje, 'manifest.json')):
        return False
    wil = json.dumps({'adressen': ['http://penguin.linux.test:8765/spraak/', f'http://127.0.0.1:{d.poort}/spraak/'], 'code': code})
    doel = os.path.join(mapje, 'lokaal.json')
    try:
        with open(doel) as fh:
            if fh.read() == wil:
                return False
    except OSError:
        pass
    fd = os.open(doel + '.deel', os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as fh:
        fh.write(wil)
    os.replace(doel + '.deel', doel)
    return True


class Server(ThreadingHTTPServer):
    daemon_threads = True
    request_queue_size = 16

    def handle_error(self, request, client_address):
        pass                                     # een afgebroken verbinding is geen logregel waard


def draai(d, extensiemap=None, klaar=None):
    s = Server(('127.0.0.1', d.poort), maak_handler(d))
    d.poort = s.server_address[1]

    def tik():
        while True:
            try:
                d.ruim_op()
                if extensiemap:
                    schrijf_lokaal(d, extensiemap)
            except Exception:
                pass
            time.sleep(20)
    threading.Thread(target=tik, daemon=True).start()
    if klaar:
        klaar(s)
    s.serve_forever()


if __name__ == '__main__':
    rek = os.environ.get('REK_MAP') or os.path.expanduser('~/.artemis-rek')
    os.umask(0o077)
    stem = ''
    try:
        with open(os.path.join(rek, 'spraak', 'stem')) as fh:
            stem = re.sub(r'[^a-z]', '', fh.read())
    except OSError:
        pass
    d = Dienst(rek, Modellen(os.path.join(rek, 'spraak', 'modellen'), stem or 'nathalie'))
    draai(d, os.environ.get('SPRAAK_MAP') or os.path.expanduser('~/spraak-voor-claude'))
