# Stand van het rek

Gemaakt 04-12-2026 03:36 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam kort geleden niet op gang (over hoogstens 6 uur opnieuw)
- controle: nee -- JARVIS: de rol draait in JARVIS zelf (blijvend, over Tailscale)
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 115; klaar op deze computer: code 115
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (04-12 01:30): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 115: 4 telefoons

## Verdeler: geheugen
- 1394 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 15:23)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 03-12 19:15: 8 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 51.6 s, bron brein, kennis op betekenis, 5.14 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 03-12 18:25 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.2 tok/s (1495 tokens) | schrijven 4.64 tok/s (middelste van 3, spreiding 0.06) | eerste woord 87.1 s, met cache 0.5 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 18.19; klok grote kern 
- 04-12 00:34 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.2 tok/s (1495 tokens) | schrijven 4.23 tok/s (middelste van 3, spreiding 0.70) | eerste woord 87.1 s, met cache 0.4 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 14.89; klok grote kern 
- opwarmen: 04-12 00:46 | 0 tokens gelezen in 0.0 s
- opwarmen: 04-12 03:32 | 398 tokens gelezen in 21.8 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 03:22:26 Controle: de stand zegt fout, maar er antwoordt een oude server; de rol wordt opnieuw opgezet.

## Laatste regels over de rollen
- 03:08:00 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.
- 03:21:09 Controle: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 03:21:56 Beheerder (het brein) koos fysiek, de vaste regel zegt rol-herstart; niets gedaan.
- 03:22:26 Controle: de stand zegt fout, maar er antwoordt een oude server; de rol wordt opnieuw opgezet.
- 03:34:04 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.

## Laatste start van het brein
- 04-12 03:28, klaar: Het brein draait op een telefoon (context 4096; 5428 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 03:27:35 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 04-12 03:28):   de rol in JARVIS kwam hier kort geleden niet op gang; de oude weg (adb). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 30-11 03:26):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server:  |   deze JARVIS heeft geen llama-server (libllamaserver.so); werk JARVIS bij.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 15% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein nee, regel ja; brein nee, regel ja; brein nee, regel ja
- de volgende klus kiezen: laatste 20 keer 100% beantwoord, 55% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein 6, regel l4; brein 6, regel l4; brein 6, regel l4
- de stand nakijken: laatste 20 keer 100% beantwoord, 85% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein let-op, regel probleem; brein let-op, regel probleem; brein in-orde, regel probleem
- de papierhandel bijstellen: laatste 16 keer 100% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein trend-voorzichtig, regel niets; brein trend-voorzichtig, regel niets; brein trend-voorzichtig, regel niets
- de range-grid kiezen: nog niet gemeten
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): nog niet gemeten
- bibliotheek vullen: 24 onderwerpen gezocht, 15 voorstellen (15 wachten op een mens, 0 goedgekeurd), 4 afgekeurd door de code, 0 niets gevonden, 5 zonder zin van het model
- bibliotheek, zoeken (04-12 03:11): zoeken lukt
- verhalen keuren: 8 wachten, 0 nagekeken (0 vragen, 0 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - 8 daarvan wachten nog op een proefversie van het rek (de verdeler of de controle schrijft, het brein keurt)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 04-12 03:11
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- stand volgens het brein: probleem -- JARVIS antwoordt niet op meerdere apparaten en rol brein antwoordt niet. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos 6 -- Klus 6 (Daarna de rest van de te-doe-lijst) kan pas uitgevoerd worden nadat een telefoon 5 (De overname-proef op het rek) is afgerond.

## Overname en niveau van slimheid
- niveau: vol (Vol model: een opvolger neemt het brein waar, met hetzelfde model.) -- gemeten 04-12 03:33
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- brein wordt waargenomen door een opvolger, sinds 04-12 03:27
  - antwoordt nu: ja; eigen telefoon bereikbaar: ja; laatste start: klaar: Het brein draait op <toestel> (context 4096; 5428 MB vrij bij het starten).
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: laadt: De controle is aan JARVIS op <toestel> gegeven; JARVIS haalt en laadt het model zelf (dat kan even duren).; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
- 04-12 03:16:09 | de eigen telefoon van brein is weer gezond; de rol gaat terug, en de opvolger krijgt zijn eigen rol weer.
- 04-12 03:21:17 | de overname-ronde duurde 131 s (een telefoon antwoordt traag op adb).
- 04-12 03:27:35 | brein was 324 s weg; de opvolger <toestel> neemt het over (met het model dat daar klaar staat).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 03:34:04 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.