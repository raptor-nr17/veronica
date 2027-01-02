# Stand van het rek

Gemaakt 02-01-2027 17:25 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: teruggegeven zonder gat; waakhond: de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: poort 5555 staat open, maar adb verbindt niet (adb gaf geen bruikbare reden): op de telefoon <tekst> tikken, of een keer de kabel

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 423 GB vrij (nagekeken 02-01 17:25)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5952 MB vrij van 16384 MB (logboeken van ARTEMIS samen 27 MB)
- waarvan ARTEMIS: 244 MB dat kan groeien (de grens is 1500 MB) en 1243 MB programma's; de rest is Linux zelf en de eigen bestanden: 8944 MB
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte
- Verhuisd naar het kaartje: 9 bestanden, samen 727 MB (nu 0, 0 MB). Laatste controle 02-01 13:50.
- 1 bestand(en) bleven op de Linux-schijf: misschien een sleutel erin, of er staat al iets anders met die naam op het kaartje.
- Snelheid (29-12): kaartje schrijft 18.1 en leest 74.2 MB per seconde, 213 kleine beetjes per seconde; de Linux-schijf 109.7, 222.1 en 384.
- De schijf van de Chromebook zelf (gemeten via een gedeelde map): 11 van 49 GB vrij.
- Reservekopie op een telefoon: 2 stuks, op slot, helemaal teruggelezen en gelijk (02-01 13:50).
- Filmstand: klaar. Veilig op twee plekken: 6, nog te doen: 0, van de telefoon gehaald: 6. (31-12 20:17)

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (02-01 11:39): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 3 telefoons

## Verdeler: geheugen
- 1330 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 26-12 13:12)

## Leesproef
- gedaan (de uitslag staat niet meer in het logboek)

## Zelfstandigheidsproef
- Zelfstandigheidsproef 31-12 02:10: 6 van 11 goed (zonder Claude; niet bewezen dat elke rol over de kabel of het eigen wifi liep; of het zonder internet gaat is niet gemeten).
- Dagproef 02-01 01:01: 2 van 6 goed (het brein bleef draaien). Nagerekend: 3 van 9 antwoorden klopten. Met opzet stil (niet goed geteld): controle.
- Dagcijfer: vandaag 100% van de tijd antwoordde een model, 100% het brein zelf; gisteren 100% van de tijd antwoordde een model, 100% het brein zelf.
- Dagproef: 0 van 7 nachten groen op een rij.
- Laatste dagproef (02-01): niet goed: controle valt in (ligt stil: zijn telefoon doet een hogere rol), controle noemt zichzelf goed (ligt stil: zijn telefoon doet een hogere rol), verdeler valt in (fout 2), controle keurt (goed antwoord: geen oordeel, fout antwoord: geen oordeel).
- Nagerekend in die proef: 3 van 9 antwoorden klopten.
- Zelfstandig: nog niet; dagen boven 95%: 4 van 7, weekproef nog niet groen. Of het zonder internet gaat is niet gemeten.
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer en het eigen wifi (het internet zelf bleef aan)
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler ja, bibliothecaris ja
  - ✗ **eigen netwerk**: niet bewezen: brein, controle, verdeler, bibliothecaris liepen alleen over Tailscale, of de weg is niet bekend
  - ✓ **stem**: een rektelefoon sprak 2.0 s over het eigen wifi (Piper in JARVIS)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 200, met de rij-code)
  - ✓ **gewone vraag**: HTTP 200 in 17.5 s (wachten 0.1 s, lezen 220 tokens in 14.7 s, schrijven 0.7 s), bron brein, kennis op betekenis, 5.86 tok/s; het antwoord klopt
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis
  - ✗ **brein bezig**: HTTP 200 in 4.4 s, invaller bezig (Qwen3.5-0.8B-Q4_0); het antwoord klopt niet
  - ✗ **brein weg**: brein gestopt: ja; HTTP 200 in 5.4 s, invaller weg (Qwen3.5-0.8B-Q4_0); het antwoord klopt niet
  - ✓ **herstel**: het brein is 46 s na het stoppen vanzelf terug (de waakhond)

## Eerste woord (vaste meting, nieuwste)
- 30-12 15:56 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.5 tok/s (1495 tokens) | schrijven 4.47 tok/s (middelste van 3, spreiding 0.11) | eerste woord 85.6 s, met cache 0.2 s | nieuwe vraag 2.2 s (24 tokens gelezen) | belasting 
- 31-12 20:33 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 18.8 tok/s (1495 tokens) | schrijven 4.90 tok/s (middelste van 3, spreiding 0.09) | eerste woord 79.6 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 
- opwarmen: 02-01 17:16 | 10 tokens gelezen in 0.9 s
- opwarmen: 02-01 17:21 | 1 tokens gelezen in 0.3 s
- gewone vragen, de laatste 2: gemiddeld 380 van de 380 tokens van de vaste tekst uit de cache (100%); 0 keer bijna alles opnieuw gelezen

## Hoe druk is de computer
- Deze computer: belasting 1,74 (2 kernen); vrij 5675 MB; gestart 1153 per minuut; vaste rekensom 5,0 ms; door ChromeOS ingehouden 7%; drukste: bash, tailscaled, adb
- versie van ARTEMIS: 13c641556121
- Zwaarste lussen (rekentijd en starts per minuut, laatste 10 min): beheerder 1,2 s, 0,4x; stand-tik 1,1 s, 0,2x; overname-tik 0,9 s, 0,8x; kanaal-tik 0,9 s, 0,8x; starts-wie 0,8 s, 0,1x; brein-beheer 0,5 s, 0,1x; versie-kijk 0,4 s, 0,8x; scan 0,4 s, 0,2x; klaarzetten-auto 0,3 s, 0,8x; brein-motor-tik 0,3 s, 0,4x (alle afgelopen opdrachten samen 10,7 s, 11,0x)
- Nieuwe processen per minuut, laatste 10 min: 1030; waarvan vier of meer tegelijk 694 (23% van de tijd); beheerder + scan 169 (56% van de tijd); beheerder + stand-tik 54 (3% van de tijd); beheerder + brein-beheer + scan 49 (9% van de tijd); beheerder + scan + stand-tik 46 (2% van de tijd); beheerder 6 (6% van de tijd); beheerder + scan + zelfronde 6 (1% van de tijd); beheerder + controle-waak + scan 6 (1% van de tijd) (de console zelf: 17 draadjes en 11 programma's per minuut)
- Starts per opdracht (gezien in 78 s): brein-beheer 462 in 1x, stand-tik 238 in 1x, overname-tik 226 in 2x, scan 133 in 1x, beheerder 132 in 2x, kabel-koppel-auto 129 in 1x, jarvis-waak 119 in 1x, kanaal-tik 66 in 2x, verhuis-tik 53 in 1x, video-tik 53 in 1x, klaarzetten-auto 51 in 2x, voortgang-controle 50 in 1x, versie-kijk 36 in 2x, brein-tweetegelijk 33 in 1x; de hele computer 2337; niet gezien 214; samen 2215; achtergebleven: ander 3
- Zwaarste blijvende processen (rekentijd per minuut, laatste 9 min): console 11,5 s, 30 nu; waakhond 6,9 s, 1 nu; tailscaled 1,8 s, 1 nu; brug 1,0 s, 9 nu; overig 0,8 s, 38 nu
- ARTEMIS-werk verdeeld (rekentijd per minuut): klaar werk 10,7 s, 0 nu; webserver 0,3 s, 2 nu; lus start-stil 0,3 s, 3 nu; andere opdracht 0,2 s, 14 nu; lus beheerder 0,1 s, 6 nu; lus overname-tik 0,1 s, 1 nu; lus scan 0,1 s, 3 nu; lus jarvis-waak 0,1 s, 1 nu
- Nieuwe starts naar naam (steekproef 6 s, per minuut): bash 1189, tr 190, python3 90, adb 80, ander 80, cut 70, awk 50, curl 40, sed 40; gemist 3246; samen 5174

## Schermenwand
- laatste opdracht in 27,9 s op 1 van 5 telefoons (9995 min geleden); een foto gemiddeld 4,7 s en 325 KB (50 foto's)

## Rollen en hun snelheid (uit vragen die toch al gesteld zijn)
| rol | model | MB vrij | lezen tok/s | schrijven tok/s | draden | eigen motor JARVIS |
|---|---|---|---|---|---|---|
| brein | Qwen3-4B-Q4_K_M | 2123 | 9,8 | 3,2 | 4 | uit |
| controle | gemma-3-4b-it-Q4_K_M | - | 20,5 | 4,7 | 4 | uit |
| verdeler | Qwen3.5-0.8B-Q4_0 | 901 | 85,5 | 16,8 | 2 | uit |
| bibliothecaris | embeddinggemma-300M-Q8_0 | 2519 | - | - | - | - |
- brein: draait nu Qwen3-4B-Q4_K_M op een opvolger

## Vragen die niet vlot door het brein gingen (nooit de vraag zelf)
- 25-12 11:01 | het brein las eerst alles opnieuw (30 s) | het brein antwoordde zelf
- 28-12 08:02 | het brein las eerst alles opnieuw (21 s) | het brein antwoordde zelf
- 31-12 02:03 | het brein was bezig met een andere vraag | invaller: verdeler
- 31-12 02:09 | het brein viel tijdens de vraag weg | invaller: verdeler
- eigen motor van JARVIS op de brein-telefoon: uit (nagekeken 02-01 17:25)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- 26-12 19:22 tot 21:23 (26 u 0 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 29-12 21:04 tot 21:24 (20 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 31-12 09:52 tot 17:20 (7 u 27 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)

## Laatste fout
- 13:57:18 Wingman: het werkje bron lukte niet (het brein antwoordde niet uit het lijstje).

## Laatste regels over de rollen
- 15:14:05 Beheerder (vaste regel, de feiten zijn niet veranderd): fysiek.
- 15:14:06 Beheerder (lokale AI): 1 telefoon(s) aan de eigenaar gemeld om fysiek te bekijken.
- 15:25:29 Beheerder (het brein) koos jarvis-waak, de vaste regel zegt rek-herstel; niets gedaan.
- 16:29:12 Beheerder (het brein) koos jarvis-waak, de vaste regel zegt rek-herstel; niets gedaan.
- 17:10:25 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).

## Laatste start van het brein
- 01-01 01:09, klaar: Het brein draait op een telefoon (context 4096; 5145 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 01:08:28 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 01-01 01:09):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 25-12 14:29):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart verdeler (log van 26-12 14:33):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart bibliothecaris (log van 26-12 18:05):   18:05:22   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   18:05:23 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 26-12 13:15):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- eigen werk van het brein, laatste etmaal: 139 min (nakijken 38, taken 80, verslag 14, overig 5); laatste uur 6 min
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 100% beantwoord, 100% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
  - laatst gevraagd 09-12 01:50, dit cijfer is van toen
- de stand nakijken: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - sinds de vraag aangepast werd (08-12 01:16): 20 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 21.2, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatst gevraagd 19-12 23:57, dit cijfer is van toen
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 100% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 02-01 14:09 brein ja, regel nee; 02-01 15:26 brein ja, regel nee; 02-01 17:12 brein ja, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
  - laatst gevraagd 17-12 22:27, dit cijfer is van toen; nu niet gevraagd: de kandidaat is de huidige instelling, er valt niets te kiezen
- de wisselbot: ja of nee tegen een kans: laatste 2 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatst gevraagd 01-01 13:09, dit cijfer is van toen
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
- 02-01 17:21: 103 van 103 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- gelezen uit: een gedeelde Drive-map; nieuwste bestand daar: 2 dagen oud
- hier is sinds 31-12 09:45 niets nieuws gekomen; staat een nieuwe video in een andere Drive-map, zet hem dan in de videomap die met Linux gedeeld is

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 02-01 17:20
- trading bot: aan, nepgeld 982.52 (begon met 1000), val vanaf de top -2.1%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 3,4% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 29,3% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 21.2, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 980.13 (begon met 1000), val vanaf de top -2%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
  - afgesloten: 1 keer, 0 met winst
- let op: geen uurkoersen
- stand volgens het brein: probleem (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): Ik zie al uren niets nieuws van Claude Code; er staan nog klussen open: pak de volgende klus van de werklijst.

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/15/5; laatste twee jaar -17.2% per jaar, val -35.6% tegen -1.6% per jaar, val -10.7%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 1.8% per jaar, val -7.1%, vast blijven 1.6% per jaar, val -2.0%

## Wisselbot-kansen (papier)
- 2 kansen beoordeeld, 0 nagekeken na 72 uur: 0 goed, 0 slecht, 0 gelijk

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.3% per jaar, val -17.5% tegen -7.8% per jaar, val -8.9%
- op ongeziene data: kiezen -6.2% per jaar, val -28.6%, vast blijven -1.7% per jaar, val -22.6%

## Leerbot 2 minuten (papier)
- 897.51 nepgeld, vandaag: trend-50-200 (vaste regel: kas), 25 dagen gespeeld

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
- vandaag (2027-01-02): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend
- voorraad: 0 dag(en) video klaar; onder de drie dagen moeten er goedgekeurde video's bij

## Overname en niveau van slimheid
- niveau: vol (Vol model: een opvolger neemt het brein waar, met hetzelfde model.) -- gemeten 02-01 17:25
- rektelefoons bereikbaar: 3 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- brein wordt waargenomen door een opvolger, sinds 01-01 01:08
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op een telefoon (context 4096; 5145 MB vrij bij het starten).
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De controle draait op een telefoon (vanzelf herstart).; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
  - de waakhond (02-01 17:25): de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
  - de overname (02-01 17:25): de telefoon van deze rol doet nu een hogere rol
- 02-01 12:23:41 | het model voor brein staat klaar op opvolger 2 (Qwen3-4B-Q4_K_M.<toestel>).
- 02-01 12:23:48 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 02-01 12:23:54 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 17:23:05 Zelfronde: 6 punten nagekeken, aandacht voor: claude.