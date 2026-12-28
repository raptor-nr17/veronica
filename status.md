# Stand van het rek

Gemaakt 28-12-2026 15:39 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee -- adb: teruggegeven zonder gat; waakhond: de rol staat niet op aan
- controle: ja -- adb: teruggegeven zonder gat
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 443 GB vrij (nagekeken 28-12 15:38)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5998 MB vrij van 16384 MB (logboeken van ARTEMIS samen 25 MB)
- waarvan ARTEMIS: 377 MB dat kan groeien (de grens is 1500 MB) en 1242 MB programma's; de rest is Linux zelf en de eigen bestanden: 8766 MB
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte
- Verhuisd naar het kaartje: 5 bestanden, samen 454 MB (nu 5, 454 MB). Laatste controle 28-12 12:00.
- 2 bestand(en) bleven op de Linux-schijf: misschien een sleutel erin, of er staat al iets anders met die naam op het kaartje.
- Snelheid (28-12): kaartje schrijft 2 en leest 0 MB per seconde, 221 kleine beetjes per seconde; de Linux-schijf 56, 72 en 86.
- De schijf van de Chromebook zelf (gemeten via een gedeelde map): 13 van 49 GB vrij.
- Reservekopie op een telefoon: 1 stuks, op slot, helemaal teruggelezen en gelijk (28-12 12:00).

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (28-12 13:26): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 4 telefoons

## Verdeler: geheugen
- 1330 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 26-12 13:12)

## Leesproef
- 04:03:30 Leesproef: alle kernen scheelt te weinig of schrijft trager (lezen 12.0 tegen 17.3, schrijven 3.75 tegen 4.70 tok/s); niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 24-12 00:21: 9 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
- Dagproef 28-12 07:37: 5 van 6 goed (het brein bleef draaien). Nagerekend: 5 van 9 antwoorden klopten.
- Dagcijfer: vandaag 100% van de tijd antwoordde een model, 87% het brein zelf; gisteren 11% van de tijd antwoordde een model, 10% het brein zelf.
- Dagproef: 0 van 7 nachten groen op een rij.
- Laatste dagproef (28-12): niet goed: verdeler valt in (fout 1, weet niet 2).
- Nagerekend in die proef: 5 van 9 antwoorden klopten.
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
- 28-12 03:57 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 18.2 tok/s (1495 tokens) | schrijven 4.74 tok/s (middelste van 3, spreiding 0.10) | eerste woord 82.3 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 
- 28-12 09:59 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 18.1 tok/s (1495 tokens) | schrijven 4.79 tok/s (middelste van 3, spreiding 0.05) | eerste woord 82.8 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 
- opwarmen: 28-12 13:18 | 1 tokens gelezen in 0.2 s
- opwarmen: 28-12 13:23 | 10 tokens gelezen in 0.6 s
- gewone vragen, de laatste 1: gemiddeld 380 van de 380 tokens van de vaste tekst uit de cache (100%); 0 keer bijna alles opnieuw gelezen

## Hoe druk is de computer
- Deze computer: belasting 2,67 (2 kernen); vrij 5716 MB; gestart 1131 per minuut; vaste rekensom 5,6 ms; door ChromeOS ingehouden 16%; drukste: bash, tailscaled, tailscale
- versie van ARTEMIS: 2af61ee89cd1
- Zwaarste lussen (rekentijd en starts per minuut, laatste 6 min): starts-wie 1,4 s, 0,2x; rek-aanwezig 1,4 s, 1,7x; stand-tik 1,4 s, 0,2x; scan 1,0 s, 0,5x; kanaal-tik 1,0 s, 0,9x; status 0,7 s, 0,2x; brein-doorsturing 0,7 s, 1,7x; overname-tik 0,7 s, 0,8x; jarvis-waak 0,4 s, 0,3x; versie-kijk 0,4 s, 0,9x (alle afgelopen opdrachten samen 13,9 s, 17,1x)
- Nieuwe processen per minuut, laatste 6 min: 1170; waarvan niets bezig 10 (7% van de tijd); vier of meer tegelijk 827 (37% van de tijd); scan + stand-tik 41 (3% van de tijd); brein-beheer + scan 38 (9% van de tijd); rijcode-auto + scan 32 (1% van de tijd); rek-aanwezig + scan 32 (4% van de tijd); scan 29 (14% van de tijd); rek-aanwezig + scan + stand-tik 28 (1% van de tijd); brein-beheer + scan + wifi-wachter-tik 25 (1% van de tijd) (de console zelf: 44 draadjes en 17 programma's per minuut)
- Starts per opdracht (gezien in 78 s): stand-tik 332 in 1x, video-tik 90 in 1x, overname-tik 60 in 1x, rek-aanwezig 59 in 3x, dienst-wacht 58 in 1x, scan 50 in 2x, kanaal-tik 48 in 2x, versie-kijk 25 in 2x, beheerder 20 in 1x, console 19 in 1x, voortgang-controle 19 in 1x, waakbewaker 15 in 1x, brein-motor-tik 14 in 1x, brein-doorsturing 12 in 2x; de hele computer 937; niet gezien 59; samen 931; achtergebleven: ander 4
- Zwaarste blijvende processen (rekentijd per minuut, laatste 9 min): console 10,7 s, 26 nu; overig 8,9 s, 40 nu; tailscaled 5,1 s, 1 nu; waakhond 4,0 s, 1 nu; brug 2,2 s, 12 nu
- ARTEMIS-werk verdeeld (rekentijd per minuut): klaar werk 10,1 s, 0 nu; lus start-stil 1,1 s, 3 nu; andere opdracht 0,6 s, 11 nu; webserver 0,4 s, 2 nu; lus scan 0,1 s, 3 nu
- Nieuwe starts naar naam (steekproef 6 s, per minuut): bash 1258, tr 160, cut 130, ander 120, adb 100, curl 90, head 70, date 40, python3 40; gemist 699; samen 2836

## Schermenwand
- laatste opdracht in 27,9 s op 1 van 5 telefoons (2688 min geleden); een foto gemiddeld 4,7 s en 325 KB (50 foto's)

## Rollen en hun snelheid (uit vragen die toch al gesteld zijn)
| rol | model | MB vrij | lezen tok/s | schrijven tok/s | draden | eigen motor JARVIS |
|---|---|---|---|---|---|---|
| brein | - | - | 18,2 | 4,9 | 4 | - |
| controle | gemma-3-4b-it-Q4_K_M | 2156 | 21,1 | 5,0 | 4 | uit |
| verdeler | Qwen3.5-0.8B-Q4_0 | 872 | 85,8 | 16,3 | 2 | uit |
| bibliothecaris | embeddinggemma-300M-Q8_0 | 2420 | - | - | - | - |

## Vragen die niet vlot door het brein gingen (nooit de vraag zelf)
- 25-12 11:01 | het brein las eerst alles opnieuw (30 s) | het brein antwoordde zelf
- 28-12 08:02 | het brein las eerst alles opnieuw (21 s) | het brein antwoordde zelf
- eigen motor van JARVIS op de brein-telefoon: uit (nagekeken 28-12 13:25)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- 24-12 02:11 tot 12:31 (10 u 19 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 26-12 19:22 tot 21:23 (26 u 0 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)

## Laatste fout
- 09:43:29 Wingman: het werkje bron lukte niet (het brein antwoordde niet uit het lijstje).

## Laatste regels over de rollen
- 09:42:36 Verdeler: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (2 keer sinds de vorige melding).
- 09:43:28 Verdeler: de eigen motor van JARVIS stond aan op deze telefoon; uitgezet (hij rekent niet naast het model).
- 12:21:06 Verdeler: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 13:40:12 Beheerder (het brein) koos les-opnieuw, de vaste regel zegt jarvis-waak; niets gedaan.
- 14:45:49 Beheerder (het brein) koos les-opnieuw, de vaste regel zegt jarvis-waak; niets gedaan.

## Laatste start van het brein
- 28-12 13:25, uit: Het brein is gestopt.
- laatste stap bij het zoeken van de telefoon: 22:11:46 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 27-12 22:13):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 25-12 14:29):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart verdeler (log van 26-12 14:33):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart bibliothecaris (log van 26-12 18:05):   18:05:22   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   18:05:23 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 26-12 13:15):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- eigen werk van het brein, laatste etmaal: 62 min (nakijken 19, taken 25, verslag 9, overig 7); laatste uur 0 min
- besluiten of Claude gepord wordt: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 25-12 22:38 brein nee, regel ja; 25-12 22:49 brein nee, regel ja; 26-12 16:35 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 95% beantwoord, 65% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
  - laatst gevraagd 09-12 01:50, dit cijfer is van toen
- de stand nakijken: laatste 20 keer 85% beantwoord, 85% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 26-12 13:58 brein geen-antwoord, regel probleem; 26-12 14:31 brein geen-antwoord, regel probleem; 26-12 18:24 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 20 keer, 85% beantwoord, 85% eens
- de papierhandel bijstellen: laatste 20 keer 95% beantwoord, 90% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 25-12 01:03 brein grid-voorzichtig, regel niets; 25-12 14:47 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 23.6, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatst gevraagd 19-12 23:57, dit cijfer is van toen
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 95% beantwoord, 85% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 26-12 15:16 brein geen-antwoord, regel nee; 27-12 23:12 brein ja, regel nee; 28-12 00:38 brein ja, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
  - laatst gevraagd 17-12 22:27, dit cijfer is van toen; nu niet gevraagd: de kandidaat is de huidige instelling, er valt niets te kiezen
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 95% beantwoord, 95% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 26-12 15:27 brein geen-antwoord, regel nee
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
- 28-12 15:39: 89 van 89 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- gelezen uit: een gedeelde Drive-map; nieuwste bestand daar: 4 uur oud

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 28-12 13:27
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 4,3% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 28,3% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 23.6, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- let op: deze stand is 2 uur oud; de telefoon met de bots meldt niets (op slot na een herstart, of JARVIS uit). Na twee uur zet ARTEMIS de bots op een andere rektelefoon.
- neerzetten (28-12 15:37): de bots stonden op een rektelefoon die 2 uur niets van de bots meldde (op slot na een herstart, of JARVIS uit); ze staan nu op een andere; niet gestart (stonden
- stand volgens het brein: probleem (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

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
- 909.02 nepgeld, vandaag: trend-50-200 (vaste regel: kas), 20 dagen gespeeld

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
- vandaag (2026-12-28): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend
- voorraad: 0 dag(en) video klaar; onder de drie dagen moeten er goedgekeurde video's bij

## Overname en niveau van slimheid
- niveau: klein (Klein model: het brein is weg; de controle of de verdeler valt in.) -- gemeten 28-12 15:39
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: uit: Het brein is gestopt.; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
  - de waakhond (28-12 15:38): de rol staat niet op aan
  - de overname (28-12 15:39): de rol staat op uit
- 28-12 10:12:22 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 28-12 10:12:29 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).
- 28-12 11:53:51 | de overname-ronde duurde 202 s (een telefoon antwoordt traag op adb).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 15:38:24 De papierhandel (nepgeld) verhuist van rektelefoon. Op de nieuwe plek begint hij met een eigen boek. Let op: niet gestart (stonden op noodrem of uit): gridbot D, trading bot 2 minuten, gridbot 2 minuten, range-grid 2 minuten, wisselbot 2 minuten.