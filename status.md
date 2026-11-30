# Stand van het rek

Gemaakt 30-11-2026 13:50 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee
- controle: nee
- verdeler: nee
- bibliothecaris: nee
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
- 30-11 08:25 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.6 tok/s (1495 tokens) | schrijven 4.74 tok/s (middelste van 3, spreiding 0.05) | eerste woord 84.7 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 
- 30-11 08:43 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.7 tok/s (1495 tokens) | schrijven 4.75 tok/s (middelste van 3, spreiding 0.04) | eerste woord 84.3 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 17.55; klok grote kern 
- opwarmen: 30-11 08:47 | 395 tokens gelezen in 15.6 s (bewaard in 0.1 s)
- opwarmen: 30-11 08:53 | 1 tokens gelezen in 0.2 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 03:25:20 Overname: de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.

## Laatste regels over de rollen
- 13:17:50 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.
- 13:30:10 Beheerder (vaste regel, het brein antwoordde niet op tijd): rol-herstart.
- 13:30:10 Beheerder: brein antwoordt al 26 rondes niet terwijl de telefoon er is; de rol wordt opnieuw opgezet.
- 13:30:10 Beheerder: verdeler antwoordt al 26 rondes niet terwijl de telefoon er is; de rol wordt opnieuw opgezet.
- 13:42:24 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.

## Laatste start van het brein
- 30-11 07:25, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 12:09:04   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- herstart brein (log van 30-11 13:30): Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart controle (log van 30-11 03:26):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server:  |   deze JARVIS heeft geen llama-server (libllamaserver.so); werk JARVIS bij.
- herstart verdeler (log van 30-11 13:30): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 10 keer 0% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de volgende klus kiezen: laatste 2 keer 0% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de stand nakijken: laatste 5 keer 20% beantwoord, 20% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de papierhandel bijstellen: nog niet gemeten
- de range-grid kiezen: nog niet gemeten
- stand volgens het brein: geen-antwoord -- RemoteDisconnected (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): controle is weg en geen opvolger is bereikbaar

## Overname en niveau van slimheid
- niveau: regels (Alleen vaste regels en het geheugen: geen model antwoordt nu.) -- gemeten 30-11 13:45
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
- controle wordt waargenomen door een opvolger, sinds 30-11 03:25
  - antwoordt nu: nee; eigen telefoon bereikbaar: nee; laatste start: fout: Geen llama-server in deze JARVIS.
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 30-11 13:05:18 | brein is 14954 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 30-11 13:39:24 | opvolger voor controle overgeslagen: de JARVIS op die telefoon heeft geen llama-server (te oud)
- 30-11 13:39:24 | controle is 17555 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 13:46:46 Nieuwe versie vanzelf geladen; venv nagelopen, ARTEMIS start binnen een minuut weer als hij aan stond.