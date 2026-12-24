#!/usr/bin/env python3
# HET WEKMODEL: hoort in het GELUID of iemand een van de namen zegt, zonder eerst alles uit te schrijven.
# Een klein eigen netje (wekmodel.json, zelf geleerd op computerstemmen) bovenop twee vrije bouwstenen: een melspectrogram en de
# spraak-kenmerken van Google speech_embedding (Apache-2.0), zoals openWakeWord ze als ONNX-bestand meelevert.
# Afspraak: geen merk, persoon of plaats in dit bestand (het gaat mee naar de openbare site van Veronica).
import json, os

VENSTER = 16                 # rijen kenmerken (80 ms per rij): ongeveer anderhalve seconde
HOOGSTE_S = 4.0              # de naam staat vooraan: verder luisteren kost alleen tijd


def naar_16k(x, rate, np):
    if rate == 16000:
        return x
    n = int(len(x) * 16000 / rate)
    if rate > 16000:                              # eerst middelen, anders vouwen hoge tonen terug
        k = max(1, int(round(rate / 16000)))
        x = np.convolve(x, np.ones(k) / k, 'same')
    return np.interp(np.arange(n) * rate / 16000, np.arange(len(x)), x)


class Wekker:
    def __init__(self, mapje, model=None):
        import numpy as np
        import onnxruntime as ort
        self.np = np
        o = ort.SessionOptions()
        o.intra_op_num_threads = o.inter_op_num_threads = 1
        self.mel = ort.InferenceSession(os.path.join(mapje, 'melspectrogram.onnx'), o, providers=['CPUExecutionProvider'])
        self.emb = ort.InferenceSession(os.path.join(mapje, 'embedding_model.onnx'), o, providers=['CPUExecutionProvider'])
        with open(model or os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wekmodel.json'), encoding='utf-8') as fh:
            m = json.load(fh)
        self.namen = m['namen']
        self.lagen = [(np.array(l['w'], dtype='float32'), np.array(l['b'], dtype='float32')) for l in m['lagen']]
        self.mid, self.breed = np.array(m['mid'], dtype='float32'), np.array(m['breed'], dtype='float32')

    def kenmerken(self, x):
        np = self.np
        x = np.concatenate([np.zeros(12400, dtype='float32'), x]).astype('float32') * 32767
        m = self.mel.run(None, {self.mel.get_inputs()[0].name: x[None]})[0].reshape(-1, 32) / 10 + 2
        v = [m[i:i + 76] for i in range(0, len(m) - 75, 8)]
        if not v:
            return np.zeros((0, 96), 'float32')
        return self.emb.run(None, {self.emb.get_inputs()[0].name: np.stack(v)[..., None].astype('float32')})[0].reshape(-1, 96)

    def net(self, v):
        np = self.np
        h = ((v - self.mid) / self.breed).reshape(len(v), -1)
        for i, (w, b) in enumerate(self.lagen):
            h = h @ w + b
            if i < len(self.lagen) - 1:
                h = np.maximum(h, 0)
        h = np.exp(h - h.max(1, keepdims=True))
        return h / h.sum(1, keepdims=True)

    def scores(self, samples, rate):
        """-> {naam: hoogste kans over de eerste seconden}; een kans telt pas als hij twee stappen achter elkaar hoog is."""
        np = self.np
        x = naar_16k(np.asarray(samples, dtype='float32'), rate, np)[:int(HOOGSTE_S * 16000)]
        top = float(np.abs(x).max()) if len(x) else 0.0
        if top <= 0:
            return {n: 0.0 for n in self.namen}
        f = self.kenmerken(np.concatenate([np.zeros(8000), x * (0.5 / top), np.zeros(6400)]).astype('float32'))
        if len(f) < VENSTER + 1:
            return {n: 0.0 for n in self.namen}
        p = self.net(np.stack([f[i - VENSTER:i] for i in range(VENSTER, len(f) + 1)]))[:, 1:]
        twee = np.minimum(p[1:], p[:-1])
        return {n: float(twee[:, i].max()) for i, n in enumerate(self.namen)}
