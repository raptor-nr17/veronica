# Stand van het rek

Gemaakt 30-11-2026 04:45 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja
- controle: nee
- verdeler: nee
- bibliothecaris: ja
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit)
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Verdeler: geheugen
- 1545 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 03:07)

## Leesproef
- 02:49:25 Leesproef: met alle kernen kwam er geen meting; niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 30-11 04:16: 4 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 88.4 s, bron brein, kennis op betekenis, 1.63 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 30-11 02:59 | Qwen3-4B-Q4_K_M.gguf, kernen  4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 14.8 tok/s (1495 tokens) | schrijven 4.13 tok/s (middelste van 3, spreiding 0.61) | eerste woord 100.8 s, met cache 0.2 s | nieuwe vraag 2.9 s (24 tokens gelezen) | belasting 20.57; klok grote kern 1
- 30-11 04:33 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 18.3 tok/s (1495 tokens) | schrijven 4.77 tok/s (middelste van 3, spreiding 0.04) | eerste woord 81.6 s, met cache 0.2 s | nieuwe vraag 1.9 s (24 tokens gelezen) | belasting 14.59; klok grote kern 
- opwarmen: 30-11 04:36 | 395 tokens gelezen in 15.3 s (bewaard in 0.1 s)
- opwarmen: 30-11 04:42 | 397 tokens gelezen in 16.0 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 03:25:20 Overname: de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.

## Laatste start van het brein
- 30-11 04:16, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 03:43:35 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?

## Overname en niveau van slimheid
- niveau: regels (Alleen vaste regels en het geheugen: geen model antwoordt nu.)
- controle wordt waargenomen door een opvolger, sinds 30-11 03:25
  - antwoordt nu: nee; eigen telefoon bereikbaar: nee; laatste start: fout: Geen llama-server in deze JARVIS.
- 30-11 04:42:58 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 30-11 04:43:03 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).
- 30-11 04:43:08 | het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 04:43:08 Overname: het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).