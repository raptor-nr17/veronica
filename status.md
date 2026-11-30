# Stand van het rek

Gemaakt 30-11-2026 08:25 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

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
- Zelfstandigheidsproef 30-11 07:25: 4 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 64.0 s, bron brein, kennis op betekenis, 5.23 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 30-11 06:05 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 18.2 tok/s (1495 tokens) | schrijven 4.80 tok/s (middelste van 3, spreiding 0.02) | eerste woord 82.2 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 16.12; klok grote kern 
- 30-11 08:22 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.8 tok/s (1495 tokens) | schrijven 4.75 tok/s (middelste van 3, spreiding 0.09) | eerste woord 83.9 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 14.87; klok grote kern 
- opwarmen: 30-11 08:09 | 397 tokens gelezen in 16.4 s (bewaard in 0.1 s)
- opwarmen: 30-11 08:16 | 397 tokens gelezen in 16.1 s (bewaard in 0.2 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 03:25:20 Overname: de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.

## Laatste start van het brein
- 30-11 07:25, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 05:51:32 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: nog niet gemeten
- de volgende klus kiezen: laatste 1 keer 0% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de stand nakijken: laatste 1 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- stand volgens het brein: probleem -- telefoon adb:<toestel> is weg (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): controle is weg en geen opvolger is bereikbaar; brein is weg en geen opvolger is bereikbaar

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 30-11 08:21
- controle wordt waargenomen door een opvolger, sinds 30-11 03:25
  - antwoordt nu: nee; eigen telefoon bereikbaar: nee; laatste start: fout: Geen llama-server in deze JARVIS.
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).
- 30-11 07:48:35 | opvolger voor brein overgeslagen: de JARVIS op die telefoon heeft geen llama-server (te oud)
- 30-11 07:48:36 | opvolger voor brein overgeslagen: de JARVIS op die telefoon heeft geen llama-server (te oud)
- 30-11 07:48:36 | brein is 481 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- een proef of modelwissel, de snelheidsmeting
- laatste regel in het logboek: 08:25:06 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd.