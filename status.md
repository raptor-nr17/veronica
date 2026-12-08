# Stand van het rek

Gemaakt 08-12-2026 23:55 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee -- adb: de rol in JARVIS kwam kort geleden niet op gang (over hoogstens 6 uur opnieuw)
- controle: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 119; klaar op deze computer: code 119
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (08-12 18:16): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 119: 4 telefoons

## Verdeler: geheugen
- 1375 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 04-12 15:15)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 08-12 23:54: 7 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 42.3 s, bron brein, kennis op betekenis, 5.38 tok/s: De controle-telefoon controleert de antwoorden van het brein met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 08-12 09:02 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.9 tok/s (1495 tokens) | schrijven 4.81 tok/s (middelste van 3, spreiding 0.06) | eerste woord 83.7 s, met cache 0.2 s | nieuwe vraag 1.9 s (24 tokens gelezen) | belasting 17.75; klok grote kern 
- 08-12 18:24 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.6 tok/s (1495 tokens) | schrijven 4.67 tok/s (middelste van 3, spreiding 0.01) | eerste woord 85.0 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 15.87; klok grote kern 
- opwarmen: 08-12 23:46 | 0 tokens gelezen in 0.0 s
- opwarmen: 08-12 23:52 | 1 tokens gelezen in 0.2 s (teruggezet uit het bestand in 0.3 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 23:50:16 Brein: de server was weg op de telefoon. Laatste teken van de server 4 min geleden; telefoon aan sinds 11148 min; adb op de telefoon gestart 37 min geleden; 4750 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fo

## Laatste regels over de rollen
- 23:22:45 Beheerder (het brein): fysiek -- telefoon <toestel> is al 787 rondes weg. De vaste regel is het eens; ik voer het uit.
- 23:22:46 Beheerder (lokale AI): 1 telefoon(s) aan de eigenaar gemeld om fysiek te bekijken.
- 23:35:15 Beheerder (het brein) koos fysiek, de vaste regel zegt rek-herstel; niets gedaan.
- 23:47:46 Beheerder (het brein) koos fysiek, de vaste regel zegt rek-herstel; niets gedaan.
- 23:50:16 Brein: de server was weg op de telefoon. Laatste teken van de server 4 min geleden; telefoon aan sinds 11148 min; adb op de telefoon gestart 37 min geleden; 4750 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fo

## Laatste start van het brein
- 08-12 23:51, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 17:35:56 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 04-12 03:37):   de rol in JARVIS kwam hier kort geleden niet op gang; de oude weg (adb). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 05-12 17:48):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.
- herstart bibliothecaris (log van 05-12 14:35): Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Bibliothecaris: de bibliothecaris-telefoon krijgt een klein embeddingmodel (zoeken op betekenis in de kennisbank); hij wordt NIET schoongeve | Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart reserve-bibliothecaris (log van 05-12 17:52):   llama-server: dotprod |   model naar de telefoon zetten (333 MB; over Tailscale duurt dat langer)... |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 95% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 08-12 23:23 brein nee, regel ja; 08-12 23:36 brein nee, regel ja; 08-12 23:48 brein nee, regel ja
  - sinds de vraag aangepast werd (08-12 05:15): 12 keer, 100% beantwoord, 0% eens
- de volgende klus kiezen: laatste 20 keer 100% beantwoord, 70% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 04:24 brein 6, regel l4; 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 15% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 3 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 54.8, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 100% beantwoord, 75% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (20 wachten op een mens, 0 goedgekeurd), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 3 wachten, 14 nagekeken (40 vragen, 25 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - vraag 1: 14 keer gevraagd, 10 keer eens; de vaste regel zei 14 keer ja
    - sinds 8 december (met "in orde" of "NIET in orde" per punt): 3 keer gevraagd, 3 keer eens
  - vraag 5: 13 keer gevraagd, 6 keer eens; de vaste regel zei 1 keer ja
    - sinds 8 december (met "in orde" of "NIET in orde" per punt): 3 keer gevraagd, 1 keer eens
  - vraag 8: 13 keer gevraagd, 9 keer eens; de vaste regel zei 13 keer ja
    - sinds 8 december (met "in orde" of "NIET in orde" per punt): 3 keer gevraagd, 3 keer eens

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 08-12 23:45
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 23,5% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 36,8% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 54.8, een range vraagt onder 20)
- stand volgens het brein: probleem -- telefoon antwoordt niet (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos l4 -- De taak meten of het brein het kan aanhouden moet als eerste worden uitgevoerd om te controleren of het brein in staat is om taken te verwerken, wat vereist is
- wacht op het besluit van het brein (porren): een rektelefoon moet fysiek bekeken worden

## Leerlab (papier)
- koersen ophalen: 4 van 22 reeksen compleet (11 munten, dag en 4 uur); BTC: 0 dagen op dagkaarsen, 29,9 dagen op 1 minuut; het lab rekent zodra alles binnen is

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 0 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 08-12 23:52
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 3 van 3 (brein, controle, verdeler)
- 08-12 17:58:58 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).
- 08-12 17:59:09 | het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).
- 08-12 21:48:54 | de overname-ronde duurde 155 s (een telefoon antwoordt traag op adb).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 23:50:16 Brein: de server was weg op de telefoon. Laatste teken van de server 4 min geleden; telefoon aan sinds 11148 min; adb op de telefoon gestart 37 min geleden; 4750 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfeen telefoonigheidsproef (stap 3: kijken of de herstart werkt), 