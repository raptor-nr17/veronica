# Stand van het rek

Gemaakt 30-11-2026 02:57 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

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
- 1473 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 01:46)

## Leesproef
- 02:49:25 Leesproef: met alle kernen kwam er geen meting; niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 30-11 02:38: 4 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 46.9 s, bron brein, kennis op betekenis, 5.26 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 30-11 02:48 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 18.0 tok/s (1495 tokens) | schrijven 4.80 tok/s (middelste van 3, spreiding 0.03) | eerste woord 83.0 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 16.02; klok grote kern 
- 30-11 02:49 | Qwen3-4B-Q4_K_M.gguf, kernen  4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --lees-alle | meting mislukt (RemoteDisconnected)
- opwarmen: 30-11 02:44 | 397 tokens gelezen in 15.4 s
- opwarmen: 30-11 02:51 | 395 tokens gelezen in 29.6 s (bewaard in 0.5 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 02:38:36 Proefbank: llama-server startte niet met '-fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock'; overgeslagen.

## Laatste start van het brein
- 30-11 01:46, klaar: Het brein draait op een telefoon (context 4096; 5045 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 02:02:15 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.)
- controle wordt waargenomen door een opvolger, sinds 30-11 02:12
  - antwoordt nu: nee; eigen telefoon bereikbaar: nee; laatste start: fout: De telefoon antwoordt nu niet op adb (verbinding weg of telefoon slaapt).
- 30-11 01:45:47 | controle was 364 s weg; de opvolger een telefoon neemt het over (met het model dat daar klaar staat).
- 30-11 02:12:38 | de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.
- 30-11 02:12:40 | controle was 363 s weg; de opvolger een telefoon neemt het over (met het model dat daar klaar staat).

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- de snelheidsmeting
- laatste regel in het logboek: 02:57:01 Beheerder (het brein) koos geen-antwoord, de vaste regel zegt rek-herstel; niets gedaan.