# Stand van het rek

Gemaakt 30-12-2026 02:09 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- controle: ja -- adb: teruggegeven zonder gat
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 433 GB vrij (nagekeken 30-12 02:09)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5978 MB vrij van 16384 MB (logboeken van ARTEMIS samen 25 MB)
- waarvan ARTEMIS: 378 MB dat kan groeien (de grens is 1500 MB) en 1242 MB programma's; de rest is Linux zelf en de eigen bestanden: 8785 MB
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte
- Verhuisd naar het kaartje: 5 bestanden, samen 454 MB (nu 0, 0 MB). Laatste controle 29-12 08:25.
- 1 bestand(en) bleven op de Linux-schijf: misschien een sleutel erin, of er staat al iets anders met die naam op het kaartje.
- Snelheid (29-12): kaartje schrijft 18.1 en leest 74.2 MB per seconde, 213 kleine beetjes per seconde; de Linux-schijf 109.7, 222.1 en 384.
- De schijf van de Chromebook zelf (gemeten via een gedeelde map): 12 van 49 GB vrij.
- Reservekopie op een telefoon: 2 stuks, op slot, helemaal teruggelezen en gelijk (29-12 08:25).

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (29-12 23:10): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 4 telefoons

## Verdeler: geheugen
- 1330 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 26-12 13:12)

## Leesproef
- gedaan (de uitslag staat niet meer in het logboek)

## Zelfstandigheidsproef
- Zelfstandigheidsproef 24-12 00:21: 9 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
- Dagproef 30-12 01:34: 5 van 6 goed (het brein bleef draaien). Nagerekend: 6 van 9 antwoorden klopten.
- Dagcijfer: vandaag 100% van de tijd antwoordde een model, 100% het brein zelf; gisteren 99% van de tijd antwoordde een model, 99% het brein zelf.
- Dagproef: 0 van 7 nachten groen op een rij.
- Laatste dagproef (30-12): niet goed: verdeler valt in (fout 1, weet niet 2).
- Nagerekend in die proef: 6 van 9 antwoorden klopten.
- Zelfstandig: nog niet; dagen boven 95%: 4 van 7, weekproef nog niet groen. Of het zonder internet gaat is niet gemeten.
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
- 29-12 15:12 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 18.0 tok/s (1495 tokens) | schrijven 4.73 tok/s (middelste van 3, spreiding 0.23) | eerste woord 83.1 s, met cache 0.3 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 
- 29-12 21:36 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.8 tok/s (1495 tokens) | schrijven 3.99 tok/s (middelste van 3, spreiding 0.56) | eerste woord 84.1 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 
- opwarmen: 30-12 01:58 | 10 tokens gelezen in 4.0 s
- opwarmen: 30-12 02:04 | 1 tokens gelezen in 2.8 s
- gewone vragen, de laatste 1: gemiddeld 380 van de 380 tokens van de vaste tekst uit de cache (100%); 0 keer bijna alles opnieuw gelezen

## Hoe druk is de computer
- Deze computer: belasting 1,60 (2 kernen); vrij 5679 MB; gestart 842 per minuut; vaste rekensom 4,7 ms; door ChromeOS ingehouden 3%; drukste: adb, bash, tailscaled
- versie van ARTEMIS: 7559bae7f711
- Zwaarste lussen (rekentijd en starts per minuut, laatste 10 min): scan 0,9 s, 0,4x; kanaal-tik 0,9 s, 0,8x; starts-wie 0,7 s, 0,1x; overname-tik 0,4 s, 0,8x; stand-tik 0,4 s, 0,1x; versie-kijk 0,4 s, 0,8x; klaarzetten-auto 0,3 s, 0,8x; rijcode-auto 0,3 s, 0,2x; wifi-wachter-tik 0,3 s, 0,1x; brein-motor-tik 0,3 s, 0,4x (alle afgelopen opdrachten samen 8,0 s, 10,5x)
- Nieuwe processen per minuut, laatste 10 min: 800; waarvan niets bezig 17 (11% van de tijd); vier of meer tegelijk 652 (43% van de tijd); scan 45 (30% van de tijd); scan + stand-tik 22 (1% van de tijd); beheerder + brein-beheer + rijcode-auto 21 (3% van de tijd); scan + stem-adb-vanzelf + wifi-wachter-tik 18 (3% van de tijd); scan + stem-adb-vanzelf 12 (2% van de tijd); meld-tik + scan 8 (2% van de tijd); beheerder + brein-beheer 4 (3% van de tijd) (de console zelf: 17 draadjes en 11 programma's per minuut)
- Starts per opdracht (gezien in 78 s): stand-tik 541 in 1x, scan 94 in 2x, video-tik 79 in 1x, brein-meet 68 in 1x, kanaal-tik 66 in 2x, brein-modelproef 49 in 1x, versie-kijk 36 in 2x, bibliothecaris-waak 27 in 1x, controle-waak 25 in 1x, klaarzetten-auto 25 in 2x, verdeler-waak 23 in 1x, brein-motor-tik 16 in 1x, waakbewaker 15 in 1x, overname-tik 14 in 1x; de hele computer 1244; niet gezien 100; samen 1235; achtergebleven: ander 1
- Zwaarste blijvende processen (rekentijd per minuut, laatste 9 min): console 9,3 s, 32 nu; waakhond 3,9 s, 3 nu; adb-server 1,2 s, 1 nu; tailscaled 1,0 s, 1 nu; overig 0,6 s, 37 nu
- ARTEMIS-werk verdeeld (rekentijd per minuut): klaar werk 7,9 s, 0 nu; lus start-stil 0,3 s, 3 nu; webserver 0,3 s, 2 nu; lus scan 0,3 s, 1 nu; lus stand-tik 0,2 s, 4 nu; lus beheerder 0,2 s, 4 nu; lus kanaal-tik 0,1 s, 2 nu; lus jarvis-waak 0,1 s, 6 nu
- Nieuwe starts naar naam (steekproef 6 s, per minuut): ander 10, bash 10, date 10; gemist 20; samen 50

## Schermenwand
- laatste opdracht in 27,9 s op 1 van 5 telefoons (4759 min geleden); een foto gemiddeld 4,7 s en 325 KB (50 foto's)

## Rollen en hun snelheid (uit vragen die toch al gesteld zijn)
| rol | model | MB vrij | lezen tok/s | schrijven tok/s | draden | eigen motor JARVIS |
|---|---|---|---|---|---|---|
| brein | Qwen3-4B-Q4_K_M | 1653 | 22,2 | 5,5 | 4 | uit |
| controle | gemma-3-4b-it-Q4_K_M | 2290 | 19,9 | 4,7 | 4 | uit |
| verdeler | Qwen3.5-0.8B-Q4_0 | 910 | 86,3 | 16,6 | 2 | uit |
| bibliothecaris | embeddinggemma-300M-Q8_0 | 2632 | - | - | - | - |
- brein: draait nu Qwen3-4B-Q4_K_M op zijn eigen telefoon

## Vragen die niet vlot door het brein gingen (nooit de vraag zelf)
- 25-12 11:01 | het brein las eerst alles opnieuw (30 s) | het brein antwoordde zelf
- 28-12 08:02 | het brein las eerst alles opnieuw (21 s) | het brein antwoordde zelf
- eigen motor van JARVIS op de brein-telefoon: uit (nagekeken 30-12 02:08)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- 24-12 02:11 tot 12:31 (10 u 19 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 26-12 19:22 tot 21:23 (26 u 0 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 29-12 21:04 tot 21:24 (20 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)

## Laatste fout
- 01:57:37 Wingman: het werkje bron lukte niet (het brein antwoordde niet uit het lijstje).

## Laatste regels over de rollen
- 22:30:25 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (2 keer sinds de vorige melding).
- 00:08:55 Beheerder (vaste regel, de feiten zijn niet veranderd): jarvis-waak.
- 00:27:54 Beheerder (vaste regel, de feiten zijn niet veranderd): jarvis-waak.
- 00:31:05 Beheerder (vaste regel, de feiten zijn niet veranderd): jarvis-waak.
- 01:44:04 Beheerder: met nadenken kwam er geen bruikbaar antwoord; voor een tweede vraag was de ronde te kort.

## Laatste start van het brein
- 28-12 20:38, klaar: Het brein draait op een telefoon (context 4096; 4218 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 21:23:52 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 27-12 22:13):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 25-12 14:29):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart verdeler (log van 26-12 14:33):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart bibliothecaris (log van 26-12 18:05):   18:05:22   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   18:05:23 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 26-12 13:15):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- eigen werk van het brein, laatste etmaal: 80 min (nakijken 16, taken 44, verslag 9, overig 9); laatste uur 1 min
- besluiten of Claude gepord wordt: laatste 20 keer 95% beantwoord, 95% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 26-12 16:35 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 95% beantwoord, 95% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
  - laatst gevraagd 09-12 01:50, dit cijfer is van toen
- de stand nakijken: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - sinds de vraag aangepast werd (08-12 01:16): 20 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 22.1, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatst gevraagd 19-12 23:57, dit cijfer is van toen
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
  - laatst gevraagd 17-12 22:27, dit cijfer is van toen; nu niet gevraagd: de kandidaat is de huidige instelling, er valt niets te kiezen
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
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
- 30-12 02:06: 97 van 97 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- gelezen uit: een gedeelde Drive-map; nieuwste bestand daar: 14 uur oud

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 30-12 00:07
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 4% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 28,4% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 22.1, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is er, maar nog geen mooi moment (de score haalt de drempel niet)
  - markt: zijwaarts; strategie: band (terug naar het midden); score 25 (drempel 60)
- let op: deze stand is 2 uur oud; de telefoon met de bots meldt niets (op slot na een herstart, of JARVIS uit). Na twee uur zet ARTEMIS de bots op een andere rektelefoon.
- neerzetten (28-12 15:37): de bots stonden op een rektelefoon die 2 uur niets van de bots meldde (op slot na een herstart, of JARVIS uit); ze staan nu op een andere; niet gestart (stonden
- stand volgens het brein: probleem (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/20/5; laatste twee jaar -16.9% per jaar, val -35.6% tegen -1.8% per jaar, val -14.0%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 2.4% per jaar, val -7.1%, vast blijven 1.9% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -5.1% per jaar, val -28.5%, vast blijven -0.9% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 907.74 nepgeld, vandaag: trend-50-200 (vaste regel: kas), 22 dagen gespeeld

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
- vandaag (2026-12-30): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend
- voorraad: 0 dag(en) video klaar; onder de drie dagen moeten er goedgekeurde video's bij

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 30-12 02:08
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 3 van 3 (brein, controle, verdeler)
- 29-12 23:17:39 | het model voor brein staat klaar op opvolger 2 (Qwen3-4B-Q4_K_M.<toestel>).
- 29-12 23:17:49 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 29-12 23:17:57 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: Overgeslagen: <adres> antwoordt niet (geen venster) -- geen STOP.