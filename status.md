# Stand van het rek

Gemaakt 27-12-2026 22:28 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: teruggegeven zonder gat
- controle: ja -- adb: teruggegeven zonder gat
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 443 GB vrij (nagekeken 27-12 22:28)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5418 MB vrij van 16384 MB (logboeken van ARTEMIS samen 24 MB)
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (27-12 21:25): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 4 telefoons

## Verdeler: geheugen
- 1330 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 26-12 13:12)

## Leesproef
- 04:03:30 Leesproef: alle kernen scheelt te weinig of schrijft trager (lezen 12.0 tegen 17.3, schrijven 3.75 tegen 4.70 tok/s); niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 24-12 00:21: 9 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
- Dagproef 26-12 19:01: 5 van 6 goed (het brein bleef draaien).
- Dagcijfer: vandaag 4% van de tijd antwoordde een model, 3% het brein zelf; gisteren 81% van de tijd antwoordde een model, 80% het brein zelf.
- Dagproef: 0 van 7 nachten groen op een rij.
- Laatste dagproef (26-12): niet goed: verdeler valt in (weet niet 3).
- Zelfstandig: nog niet; dagen boven 95%: 2 van 7, weekproef nog niet groen. Of het zonder internet gaat is niet gemeten.
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **stem**: een rektelefoon sprak 2.0 s over het eigen wifi (Piper in JARVIS)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 38.6 s, bron brein, kennis op betekenis, 3.39 tok/s
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis
  - ✓ **brein bezig**: HTTP 200 in 29.1 s, invaller bezig (gemma-3-4b-it-Q4_K_M)
  - ✓ **brein weg**: brein gestopt: ja; HTTP 200 in 71.9 s, invaller weg (gemma-3-4b-it-Q4_K_M)
  - ✗ **herstel**: het brein kwam niet binnen 900 s terug

## Eerste woord (vaste meting, nieuwste)
- 26-12 16:17 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 16.6 tok/s (1495 tokens) | schrijven 4.02 tok/s (middelste van 3, spreiding 0.54) | eerste woord 90.3 s, met cache 0.3 s | nieuwe vraag 2.4 s (24 tokens gelezen) | belasting 
- 27-12 21:53 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.2 tok/s (1495 tokens) | schrijven 4.56 tok/s (middelste van 3, spreiding 0.34) | eerste woord 86.9 s, met cache 0.2 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 
- opwarmen: 27-12 22:21 | 10 tokens gelezen in 2.3 s (teruggezet uit het bestand in 0.9 s)
- opwarmen: 27-12 22:26 | 10 tokens gelezen in 1.9 s

## Hoe druk is de computer
- Deze computer: belasting 6,24 (2 kernen); vrij 5852 MB; gestart 1841 per minuut; drukste: bash, python3, tailscaled
- versie van ARTEMIS: dc72ff45b48f
- Zwaarste lussen (rekentijd en starts per minuut, laatste 10 min): rek-aanwezig 10,4 s, 1,7x; scan 5,1 s, 0,3x; beheerder 5,0 s, 0,9x; brein-beheer 4,2 s, 0,1x; stand-tik 3,4 s, 0,1x; kanaal-tik 3,4 s, 0,8x; wifi-wachter-tik 3,3 s, 0,2x; overname-tik 3,2 s, 0,7x; controle-waak 2,1 s, 0,5x; jarvis-waak 2,0 s, 0,4x (alle afgelopen opdrachten samen 62,4 s, 12,8x)
- Nieuwe processen per minuut, laatste 10 min: 1794; waarvan niets bezig 0 (2% van de tijd); vier of meer tegelijk 1463 (81% van de tijd); rek-aanwezig + scan 156 (8% van de tijd); rek-aanwezig + scan + stand-tik 51 (1% van de tijd); brein-beheer + rek-aanwezig 39 (1% van de tijd); scan 36 (5% van de tijd); rek-aanwezig 32 (2% van de tijd); rijcode-auto + scan 18 (1% van de tijd) (de console zelf: 26 draadjes en 12 programma's per minuut)
- Starts per opdracht (gezien in 78 s): rek-aanwezig 509 in 6x, rijcode-auto 169 in 1x, overname-tik 121 in 1x, scan 80 in 1x, andere programma's 39 in 2x, wifi-wachter-tik 34 in 1x, bibliothecaris-waak 30 in 1x, kanaal-tik 29 in 2x, console 27 in 1x, beheerder 19 in 1x, brein-tweetegelijk 19 in 1x, brein-waak 19 in 1x, brein-motor-tik 16 in 1x, verhuis-tik 16 in 1x; de hele computer 1457; niet gezien 151; samen 1444; achtergebleven: ander 2, bash 1
- Zwaarste blijvende processen (rekentijd per minuut, laatste 9 min): console 62,6 s, 26 nu; waakhond 9,8 s, 1 nu; overig 4,4 s, 37 nu; tailscaled 4,1 s, 1 nu; adb-server 1,9 s, 1 nu
- ARTEMIS-werk verdeeld (rekentijd per minuut): klaar werk 59,8 s, 0 nu; andere opdracht 1,2 s, 10 nu; webserver 1,1 s, 2 nu; lus start-stil 0,8 s, 3 nu; lus stand-tik 0,4 s, 7 nu; lus scan 0,1 s, 3 nu
- Nieuwe starts naar naam (steekproef 6 s, per minuut): python (draadje) 2033, bash 1475, sed 149, ander (draadje) 110, python3 100, ander 60, curl 60, grep 60, tr 40; gemist 5570; samen 9874

## Schermenwand
- laatste opdracht in 27,9 s op 1 van 5 telefoons (1658 min geleden); een foto gemiddeld 3,6 s en 257 KB (50 foto's)

## Rollen en hun snelheid (uit vragen die toch al gesteld zijn)
| rol | model | MB vrij | lezen tok/s | schrijven tok/s | draden | eigen motor JARVIS |
|---|---|---|---|---|---|---|
| brein | Qwen3-4B-Q4_K_M | 1171 | 24,2 | 4,3 | 4 | uit |
| controle | gemma-3-4b-it-Q4_K_M | 2500 | 19,9 | 1,6 | 4 | uit |
| verdeler | Qwen3.5-0.8B-Q4_0 | 724 | 85,8 | 16,3 | 2 | uit |
| bibliothecaris | embeddinggemma-300M-Q8_0 | 2512 | - | - | - | - |
- brein: draait nu Qwen3-4B-Q4_K_M op zijn eigen telefoon

## Vragen die niet vlot door het brein gingen (nooit de vraag zelf)
- 25-12 11:01 | het brein las eerst alles opnieuw (30 s) | het brein antwoordde zelf
- eigen motor van JARVIS op de brein-telefoon: uit (nagekeken 27-12 22:27)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- 24-12 02:11 tot 12:31 (10 u 19 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 26-12 19:22 tot 21:23 (26 u 0 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)

## Laatste fout
- 22:22:02 Controle: de server was weg op de telefoon. Laatste teken van de server 10 min geleden (zonder vragen schrijft hij niets, dus hij kan later gestopt zijn); telefoon aan sinds 1997 min; adb op de telefoon gestart 1996 min geleden; 5189 MB vrij. Oorzaak volgens de telefoon: door ARTEMIS zelf g

## Laatste regels over de rollen
- 21:40:50 Beheerder (het brein): jarvis-waak. De vaste regel is het eens; ik voer het uit.
- 21:50:02 Beheerder (het brein): jarvis-waak. De vaste regel is het eens; ik voer het uit.
- 21:58:35 Beheerder (vaste regel, de feiten zijn niet veranderd): jarvis-waak.
- 22:22:02 Controle: de server was weg op de telefoon. Laatste teken van de server 10 min geleden (zonder vragen schrijft hij niets, dus hij kan later gestopt zijn); telefoon aan sinds 1997 min; adb op de telefoon gestart 1996 min geleden; 5189 MB vrij. Oorzaak volgens de telefoon: door ARTEMIS zelf g
- 22:24:42 Beheerder: met nadenken kwam 3 rondes achter elkaar geen bruikbaar antwoord; de nakijkronde vraagt een dag zonder nadenken.

## Laatste start van het brein
- 27-12 22:20, klaar: Het brein draait weer op een telefoon (teruggegeven zonder gat).
- laatste stap bij het zoeken van de telefoon: 22:11:46 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 27-12 22:13):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 25-12 14:29):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart verdeler (log van 26-12 14:33):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart bibliothecaris (log van 26-12 18:05):   18:05:22   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   18:05:23 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 26-12 13:15):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- eigen werk van het brein, laatste etmaal: 12 min (nakijken 11, taken 0, verslag 1, overig 0); laatste uur 12 min
- besluiten of Claude gepord wordt: laatste 20 keer 95% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 25-12 22:38 brein nee, regel ja; 25-12 22:49 brein nee, regel ja; 26-12 16:35 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 95% beantwoord, 45% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
  - laatst gevraagd 09-12 01:50, dit cijfer is van toen
- de stand nakijken: laatste 20 keer 85% beantwoord, 50% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 26-12 13:58 brein geen-antwoord, regel probleem; 26-12 14:31 brein geen-antwoord, regel probleem; 26-12 18:24 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 20 keer, 85% beantwoord, 50% eens
  - laatst gevraagd 26-12 19:15, dit cijfer is van toen
- de papierhandel bijstellen: laatste 20 keer 90% beantwoord, 85% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 23-12 23:09 brein geen-antwoord, regel niets; 25-12 01:03 brein grid-voorzichtig, regel niets; 25-12 14:47 brein geen-antwoord, regel niets
  - laatst gevraagd 26-12 17:20, dit cijfer is van toen
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 25.6, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatst gevraagd 19-12 23:57, dit cijfer is van toen
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 95% beantwoord, 95% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 26-12 15:16 brein geen-antwoord, regel nee
  - laatst gevraagd 26-12 18:55, dit cijfer is van toen
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
  - laatst gevraagd 17-12 22:27, dit cijfer is van toen; nu niet gevraagd: de kandidaat is de huidige instelling, er valt niets te kiezen
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 95% beantwoord, 95% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 26-12 15:27 brein geen-antwoord, regel nee
  - laatst gevraagd 26-12 19:05, dit cijfer is van toen
- de bibliotheek keuren (reclame, bouwdetails, toerist): nog niet gemeten
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (0 wachten op de keurmeester, 11 goedgekeurd, waarvan 0 door de keurmeester, 0 afgewezen door de keurmeester), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 0 wachten, 24 nagekeken (72 vragen, 44 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - vraag 1: 24 keer gevraagd, 16 keer eens; de vaste regel zei 22 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 10 keer gevraagd, 6 keer eens
  - vraag 5: 24 keer gevraagd, 14 keer eens; de vaste regel zei 1 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 10 keer gevraagd, 7 keer eens
  - vraag 8: 24 keer gevraagd, 14 keer eens; de vaste regel zei 24 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 10 keer gevraagd, 5 keer eens

## Videobibliotheek
- 27-12 22:27: 83 van 83 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- gelezen uit: een gedeelde Drive-map; nieuwste bestand daar: 0 uur oud
- kaartje van de Chromebook (177 uur geleden gemeten): 0 MB vrij; 22 bestanden van ARTEMIS op te ruimen (23326 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 27-12 22:28
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 0,7% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 28,6% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 25.6, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- stand volgens het brein: probleem (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): Ik zie al uren niets nieuws van Claude Code; er staan nog klussen open: pak de volgende klus van de werklijst.

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/20/5; laatste twee jaar -16.9% per jaar, val -35.6% tegen -1.9% per jaar, val -14.0%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 4.5% per jaar, val -7.1%, vast blijven 2.8% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -5.6% per jaar, val -28.7%, vast blijven -0.1% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 914.87 nepgeld, vandaag: trend-50-200 (vaste regel: kas), 19 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Spellen op de rektelefoons (Linieslag, Havenoorlog)
- controle-1 linie-austerlitz: chip ANGLE (ARM, Mali-G76, OpenGL ES 3.2); beeld Midden, detail 32 px, scherpte 1.5: 60 beelden/s (traagste 10% 16.8 ms); vloeiend op beeld Midden, detail 32 px, scherpte 1.5 (gemeten 26-12 15:11)
- controle-1 linie-bunkerhill: chip ANGLE (ARM, Mali-G76, OpenGL ES 3.2); beeld Midden, detail 32 px, scherpte 1.5: 60 beelden/s (traagste 10% 16.8 ms); vloeiend op beeld Midden, detail 32 px, scherpte 1.5 (gemeten 26-12 15:12)
- controle-1 oorlog-friesland: chip ANGLE (ARM, Mali-G76, OpenGL ES 3.2); detail auto, stijl echt: 60 beelden/s (traagste 10% 16.8 ms); vloeiend op detail auto, stijl echt (gemeten 26-12 15:12)

## YouTube
- vandaag (2026-12-27): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend
- voorraad: 0 dag(en) video klaar; onder de drie dagen moeten er goedgekeurde video's bij

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 27-12 22:28
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 3 van 3 (brein, controle, verdeler)
- 27-12 22:11:45 | brein was 287 s weg; de opvolger een telefoon neemt het over (met het model dat daar klaar staat).
- 27-12 22:19:28 | de eigen telefoon van brein is weer bereikbaar; zijn model laadt daar stil ernaast, de opvolger blijft antwoorden.
- 27-12 22:20:31 | brein antwoordt weer op zijn eigen telefoon; de rol gaat terug (poging 2) zonder gat, en de opvolger krijgt zijn eigen rol weer.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 22:24:42 Beheerder: met nadenken kwam 3 rondes achter elkaar geen bruikbaar antwoord; de nakijkronde vraagt een dag zonder nadenken.