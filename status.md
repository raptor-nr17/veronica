# Stand van het rek

Gemaakt 05-12-2026 20:52 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam kort geleden niet op gang (over hoogstens 6 uur opnieuw)
- controle: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 115; klaar op deze computer: code 115
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (05-12 14:55): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 115: 4 telefoons

## Verdeler: geheugen
- 1375 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 04-12 15:15)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 05-12 20:47: 8 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 34.3 s, bron brein, kennis op betekenis, 4.82 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 05-12 13:02 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.4 tok/s (1495 tokens) | schrijven 4.58 tok/s (middelste van 3, spreiding 0.40) | eerste woord 85.9 s, met cache 0.2 s | nieuwe vraag 2.4 s (24 tokens gelezen) | belasting 14.99; klok grote kern 
- 05-12 18:57 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 16.7 tok/s (1495 tokens) | schrijven 4.31 tok/s (middelste van 3, spreiding 0.12) | eerste woord 89.4 s, met cache 0.5 s | nieuwe vraag 2.4 s (24 tokens gelezen) | belasting 15.30; klok grote kern 
- opwarmen: 05-12 20:43 | 10 tokens gelezen in 0.8 s
- opwarmen: 05-12 20:49 | 1 tokens gelezen in 0.4 s (teruggezet uit het bestand in 25.6 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 20:47:09 Brein: de server was weg op de telefoon. Laatste teken van de server 2 min geleden; telefoon aan sinds 6645 min; adb op de telefoon gestart 42 min geleden; 4472 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fou

## Laatste regels over de rollen
- 17:51:21 Bibliothecaris: de vorige poging voor de reserve lukte niet (zie console-bibreserve-rol.log); ik probeer het opnieuw.
- 17:51:26 Bibliothecaris: de server was weg op de telefoon. Laatste teken van de server 449 min geleden; telefoon aan sinds 17285 min; adb op de telefoon gestart 4 min geleden; 3557 MB vrij. Oorzaak volgens de telefoon: de server brak zelf af (een afbreekregel in zijn logboek).
- 17:57:30 Bibliothecaris: de bibliothecaris-telefoon antwoordt weer; de reserve op de controle-telefoon is gestopt.
- 20:36:59 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd: zelfstandig.
- 20:47:09 Brein: de server was weg op de telefoon. Laatste teken van de server 2 min geleden; telefoon aan sinds 6645 min; adb op de telefoon gestart 42 min geleden; 4472 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fou

## Laatste start van het brein
- 05-12 20:47, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 16:06:30 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 04-12 03:37):   de rol in JARVIS kwam hier kort geleden niet op gang; de oude weg (adb). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 05-12 17:48):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.
- herstart bibliothecaris (log van 05-12 14:35): Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Bibliothecaris: de bibliothecaris-telefoon krijgt een klein embeddingmodel (zoeken op betekenis in de kennisbank); hij wordt NIET schoongeve | Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart reserve-bibliothecaris (log van 05-12 17:52):   llama-server: dotprod |   model naar de telefoon zetten (333 MB; over Tailscale duurt dat langer)... |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 95% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein nee, regel ja; brein nee, regel ja; brein nee, regel ja
- de volgende klus kiezen: laatste 20 keer 100% beantwoord, 70% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein 6, regel l4; brein 6, regel l4; brein 6, regel l4
- de stand nakijken: laatste 20 keer 100% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein in-orde, regel probleem; brein in-orde, regel probleem; brein in-orde, regel probleem
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- de range-grid kiezen: nog niet gemeten
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 95% beantwoord, 60% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (20 wachten op een mens, 0 goedgekeurd), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 0 wachten, 8 nagekeken (24 vragen, 13 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - vraag 1: 8 keer gevraagd, 4 keer eens; de vaste regel zei 8 keer ja
  - vraag 5: 8 keer gevraagd, 4 keer eens; de vaste regel zei 1 keer ja
  - vraag 8: 8 keer gevraagd, 5 keer eens; de vaste regel zei 8 keer ja

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 05-12 20:40
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- stand volgens het brein: in-orde -- Alle gegeven apparaten werken correct, inclusief de telefoon <toestel> en SearXNG. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos l4 -- De taak meten of het brein het kan aanhouden moet als eerste worden uitgevoerd om te controleren of het brein in staat is om taken te verwerken, wat vereist is前

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 05-12 20:49
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 3 van 3 (brein, controle, verdeler)
- 05-12 19:36:37 | het model voor brein staat klaar op opvolger 2 (Qwen3-4B-Q4_K_M.<toestel>).
- 05-12 19:36:46 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 05-12 19:36:53 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 20:47:52 JARVIS op de verdeler-telefoon (<toestel>) meldde zich niet bij de relay; ik heb JARVIS opnieuw geopend.