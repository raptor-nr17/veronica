#!/usr/bin/env bash
# DE SPRAAKDIENST KLAARZETTEN in de Linux-omgeving van deze computer: een eigen Python-omgeving, de modellen (gecontroleerd op hun
# vingerafdruk) en een dienst die vanzelf meestart. Alles onder $REK_MAP/spraak; niets daarbuiten behalve het dienstbestand van systemd.
#   spraakdienst.sh aan     ophalen wat nog ontbreekt en starten (mag altijd opnieuw; een afgebroken download gaat verder)
#   spraakdienst.sh herstart / uit / stand
# Afspraak: geen merk, persoon of plaats in dit bestand (het gaat mee naar de openbare site van Veronica).
set -u
REK_MAP="${REK_MAP:-$HOME/.artemis-rek}"
HIER="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
D="$REK_MAP/spraak"; M="$D/modellen"; V="$D/venv"; POORT="${SPRAAK_POORT:-8771}"
DIENST=spraakdienst.service; EENHEID="$HOME/.config/systemd/user/$DIENST"
umask 077
meld() { printf '%s\n' "$*"; }
stop() { meld "NEE: $*"; exit 1; }
heeft_systemd() { [ "${SPRAAK_ZONDER_SYSTEMD:-}" != 1 ] && command -v systemctl >/dev/null 2>&1 && systemctl --user show-environment >/dev/null 2>&1; }

haal() {   # $1 naam in modellen.txt, $2 doelbestand
  local regel adres som
  regel="$(grep "^$1|" "$HIER/modellen.txt")" || stop "onbekend model $1"
  adres="$(printf '%s' "$regel" | cut -d'|' -f2)"; som="$(printf '%s' "$regel" | cut -d'|' -f3)"
  case "$adres" in https://github.com/k2-fsa/sherpa-onnx/releases/download/*|https://github.com/dscripka/openWakeWord/releases/download/*) ;; *) stop "vreemd adres voor $1" ;; esac
  if [ -s "$2" ] && printf '%s  %s\n' "$som" "$2" | sha256sum -c --status; then return 0; fi
  meld "Ik haal $1 op..."
  local p
  for p in 1 2 3; do
    curl -fL --proto '=https' --proto-redir '=https' --retry 2 -C - -sS -o "$2.deel" "$adres"
    if printf '%s  %s\n' "$som" "$2.deel" | sha256sum -c --status 2>/dev/null; then mv -f "$2.deel" "$2"; return 0; fi
    # een hele maar verkeerde download niet aanvullen: opnieuw beginnen
    [ "$p" -ge 2 ] && rm -f "$2.deel"
    sleep 2
  done
  stop "$1 kwam niet goed binnen (de controle klopt niet of er is geen internet); probeer het zo nog eens"
}

pak_uit() {   # $1 archief, $2 doelmap, $3.. namen (of een map) die we nodig hebben; de rest blijft liggen
  local a="$1" doel="$2"; shift 2
  python3 -I - "$a" "$doel" "$@" <<'PY' || stop "uitpakken lukte niet"
import os, shutil, sys, tarfile, tempfile
a, doel, wil = sys.argv[1], sys.argv[2], sys.argv[3:]
t = tempfile.mkdtemp(dir=os.path.dirname(doel))
try:
    with tarfile.open(a, 'r:bz2') as z:
        for m in z:
            d = m.name.split('/', 1)
            if len(d) != 2 or not (m.isfile() or m.isdir()) or '..' in m.name.split('/') or m.name.startswith('/'): continue
            if not any(d[1] == w or d[1].startswith(w + '/') for w in wil): continue
            m.name = d[1]; m.mode = 0o700 if m.isdir() else 0o600
            z.extract(m, t, set_attrs=False)
    missen = [w for w in wil if not os.path.exists(os.path.join(t, w))]
    if missen: raise SystemExit('ontbreekt: ' + ', '.join(missen))
    shutil.rmtree(doel, ignore_errors=True); os.replace(t, doel); t = None
finally:
    if t: shutil.rmtree(t, ignore_errors=True)
PY
}

omgeving() {
  local wil="sherpa-onnx==1.13.8 onnxruntime==1.22.1"   # 1.13.8 met opzet: vanaf 2.0 kan Piper zelf geen tekst meer omzetten naar klanken
  if [ -x "$V/bin/python" ] && [ "$(cat "$V/wil" 2>/dev/null)" = "$wil" ] && "$V/bin/python" -c 'import sherpa_onnx, onnxruntime, numpy' 2>/dev/null; then return 0; fi
  meld "Ik maak de Python-omgeving..."
  rm -rf "${V:?}"
  # shellcheck disable=SC2086
  if command -v uv >/dev/null 2>&1; then
    uv venv -q --python 3.12 "$V" && uv pip install -q --python "$V/bin/python" $wil numpy || stop "de Python-omgeving lukte niet"
  else
    python3 -m venv "$V" && "$V/bin/pip" install -q --only-binary=:all: $wil numpy || stop "de Python-omgeving lukte niet (ontbreekt python3-venv?)"
  fi
  "$V/bin/python" -c 'import sherpa_onnx, onnxruntime, numpy' || stop "de spraakbibliotheek start niet op deze computer"
  printf '%s' "$wil" >"$V/wil"
}

start() {
  if heeft_systemd; then
    mkdir -p "$(dirname "$EENHEID")"
    cat >"$EENHEID" <<UNIT
[Unit]
Description=Spraak op deze computer (verstaan en praten)
StartLimitIntervalSec=0
[Service]
Environment=REK_MAP=$REK_MAP
ExecStart=$V/bin/python -I $HIER/spraak_dienst.py
Restart=always
RestartSec=5
Nice=5
MemoryMax=2G
NoNewPrivileges=true
[Install]
WantedBy=default.target
UNIT
    systemctl --user daemon-reload; systemctl --user enable -q "$DIENST"; systemctl --user restart "$DIENST" || stop "de dienst start niet"
  else
    uit_los; REK_MAP="$REK_MAP" setsid nohup "$V/bin/python" -I "$HIER/spraak_dienst.py" >"$D/dienst.log" 2>&1 </dev/null & printf '%s' "$!" >"$D/dienst.pid"
  fi
  local i
  for i in $(seq 1 40); do (exec 3<>"/dev/tcp/127.0.0.1/$POORT") 2>/dev/null && { meld "KLAAR: de spraak draait op deze computer."; return 0; }; sleep 0.5; done
  stop "de dienst antwoordt niet"
}
uit_los() {
  local p; p="$(cat "$D/dienst.pid" 2>/dev/null | tr -cd 0-9)"
  if [ -n "$p" ] && tr '\0' ' ' <"/proc/$p/cmdline" 2>/dev/null | grep -q spraak_dienst.py; then kill "$p" 2>/dev/null; sleep 1; fi
  rm -f "$D/dienst.pid"
}

case "${1:-stand}" in
  aan)
    mkdir -p "$M"; exec 9>"$D/slot"; flock -n 9 || { meld "Het klaarzetten loopt al."; exit 0; }
    if [ ! -s "$M/parakeet/encoder.int8.onnx" ]; then
      vrij="$(df -Pm "$D" | awk 'NR==2{print $4}')"
      [ "${vrij:-0}" -ge "${SPRAAK_MIN_MB:-2500}" ] || stop "te weinig ruimte: $vrij MB vrij, nodig 2500 MB"
    fi
    omgeving
    if [ ! -s "$M/parakeet/encoder.int8.onnx" ]; then haal parakeet "$D/parakeet.tar.bz2"; meld "Ik pak het luistermodel uit..."; pak_uit "$D/parakeet.tar.bz2" "$M/parakeet" encoder.int8.onnx decoder.int8.onnx joiner.int8.onnx tokens.txt README.md; rm -f "$D/parakeet.tar.bz2"; fi
    if [ ! -s "$M/stem/nl_BE-nathalie-medium.onnx" ]; then haal stem "$D/stem.tar.bz2"; pak_uit "$D/stem.tar.bz2" "$M/stem" nl_BE-nathalie-medium.onnx tokens.txt espeak-ng-data MODEL_CARD; rm -f "$D/stem.tar.bz2"; fi
    mkdir -p "$M/wek"; haal wek-mel "$M/wek/melspectrogram.onnx"; haal wek-kenmerk "$M/wek/embedding_model.onnx"
    exec 9>&-
    start ;;
  herstart) [ -x "$V/bin/python" ] || stop "nog niet klaargezet"; start ;;
  uit) if heeft_systemd; then systemctl --user disable -q --now "$DIENST" 2>/dev/null; fi; uit_los; meld "De spraak op deze computer staat uit. De modellen blijven staan." ;;
  stand) if (exec 3<>"/dev/tcp/127.0.0.1/$POORT") 2>/dev/null; then meld "Spraak op deze computer: aan"; elif [ -x "$V/bin/python" ]; then meld "Spraak op deze computer: klaargezet, maar hij antwoordt niet"; else meld "Spraak op deze computer: nog niet klaargezet"; fi ;;
  *) stop "gebruik: aan, herstart, uit of stand" ;;
esac
