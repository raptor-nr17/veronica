# Stand van het rek

Gemaakt 30-11-2026 01:58 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja
- controle: nee
- verdeler: ja
- bibliothecaris: nee
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit)
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Verdeler: geheugen
- 1473 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 01:46)

## Leesproef
- 01:13:02 Leesproef: de meting van de huidige opstelling kwam niet rond; NIET afgevinkt, de volgende keer opnieuw.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 30-11 01:08: 4 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 64.0 s, bron brein, kennis op betekenis, 5.13 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 30-11 01:29 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (TimeoutError)
- 30-11 01:52 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.8 tok/s (1495 tokens) | schrijven 4.79 tok/s (middelste van 3, spreiding 0.17) | eerste woord 83.8 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 16.23; klok grote kern 
- opwarmen: 30-11 01:49 | 398 tokens gelezen in 15.6 s (bewaard in 0.1 s)
- opwarmen: 30-11 01:57 | 395 tokens gelezen in 15.6 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 01:45:45 Overname: de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.

## Laatste start van het brein
- 30-11 01:46, klaar: Het brein draait op een telefoon (context 4096; 5045 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 01:45:41 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.)
- controle wordt waargenomen door een opvolger, sinds 30-11 01:45
  - antwoordt nu: nee; eigen telefoon bereikbaar: nee; laatste start: fout: Geen llama-server in deze JARVIS.
- 30-11 01:45:39 | de eigen telefoon van brein is weer gezond; de rol gaat terug, en de opvolger krijgt zijn eigen rol weer.
- 30-11 01:45:45 | de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.
- 30-11 01:45:47 | controle was 364 s weg; de opvolger een telefoon neemt het over (met het model dat daar klaar staat).

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 01:57:32 Beheerder (het brein) koos geen-antwoord, de vaste regel zegt fysiek; niets gedaan.