# Stand van het rek

Gemaakt 04-12-2026 01:02 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee -- JARVIS: de rol draait in JARVIS zelf (blijvend, over Tailscale)
- controle: ja
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 115; klaar op deze computer: code 115
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (03-12 19:13): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 115: 4 telefoons

## Verdeler: geheugen
- 1394 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 15:23)

## Leesproef
- 02:49:25 Leesproef: met alle kernen kwam er geen meting; niet gekozen.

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
- opwarmen: 04-12 00:35 | 395 tokens gelezen in 17.8 s (bewaard in 0.1 s)
- opwarmen: 04-12 00:46 | 0 tokens gelezen in 0.0 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 19:22:04 Fout-dagboek: 1 nieuwe vraag/vragen; de dagboekles vanzelf.

## Laatste regels over de rollen
- 00:53:34 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd.
- 00:56:34 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd.
- 00:57:00 Brein: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 00:58:19 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.
- 01:02:43 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd.

## Laatste start van het brein
- 03-12 19:14, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 00:49:05 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 04-12 00:57):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   de rol brein draait nu in JARVIS zelf (blijvend: na een herstart komt hij vanzelf terug), bereikbaar over Tailscale. JARVIS haalt het mode | Brein: er loopt al een poging (zie Brein: status).
- herstart controle (log van 30-11 03:26):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server:  |   deze JARVIS heeft geen llama-server (libllamaserver.so); werk JARVIS bij.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 15% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de volgende klus kiezen: laatste 20 keer 100% beantwoord, 60% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de stand nakijken: laatste 20 keer 100% beantwoord, 90% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- de papierhandel bijstellen: laatste 14 keer 100% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de range-grid kiezen: nog niet gemeten
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): nog niet gemeten
- bibliotheek vullen: 24 onderwerpen gezocht, 13 voorstellen (13 wachten op een mens, 0 goedgekeurd), 4 afgekeurd door de code, 0 niets gevonden, 7 zonder zin van het model
- bibliotheek, zoeken (04-12 00:35): zoeken lukt

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 04-12 00:35
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- stand volgens het brein: probleem -- de telefoon antwoordt niet op JARVIS (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos l4 -- L4 moet als volgende gedaan worden omdat het de eerste opdracht in de gegeven volgorde is en er is geen aanduiding dat een andere opdracht eerst moet worden uit

## Overname en niveau van slimheid
- niveau: klein (Klein model: het brein is weg; de controle of de verdeler valt in.) -- gemeten 04-12 01:00
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 1 van 3 (brein, controle, verdeler)
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).; poort: geen antwoord op de eigen poort binnen 8 s (vastgelopen of traag)
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De controle draait op <toestel> (context 4096; 4744 MB vrij bij het starten).; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
- 04-12 00:49:04 | brein was 368 s weg; de opvolger <toestel> neemt het over (met het model dat daar klaar staat).
- 04-12 00:57:26 | de eigen telefoon van brein is weer gezond; de rol gaat terug, en de opvolger krijgt zijn eigen rol weer.
- 04-12 00:58:32 | de overname-ronde duurde 118 s (een telefoon antwoordt traag op adb).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 01:02:43 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd.