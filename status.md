# Stand van het rek

Gemaakt 26-12-2026 02:48 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- controle: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- verdeler: nee -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS); waakhond: de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> offline

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 443 GB vrij (nagekeken 26-12 02:47)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5289 MB vrij van 16384 MB (logboeken van ARTEMIS samen 24 MB)
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (26-12 01:02): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 4 telefoons

## Verdeler: geheugen
- 1542 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 22-12 09:34)

## Leesproef
- 12:26:25 Leesproef: alle kernen scheelt te weinig of schrijft trager (lezen 16.1 tegen 17.2, schrijven 4.13 tegen 4.43 tok/s); niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 24-12 00:21: 9 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
- Dagproef 26-12 00:04: 3 van 6 goed (het brein bleef draaien).
- Dagcijfer: vandaag 100% van de tijd antwoordde een model, 100% het brein zelf; gisteren 100% van de tijd antwoordde een model, 92% het brein zelf.
- Dagproef: 0 van 7 nachten groen op een rij.
- Laatste dagproef (26-12): niet goed: brein (fout 3), verdeler valt in (geen antwoord 3), verdeler noemt zichzelf goed (geen antwoord).
- Zelfstandig: nog niet; dagen boven 95%: 2 van 7, weekproef nog niet groen.
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **stem**: een rektelefoon sprak 2.0 s over het eigen wifi (Piper in JARVIS)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 38.6 s, bron brein, kennis op betekenis, 3.39 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis
  - ✓ **brein bezig**: HTTP 200 in 29.1 s, invaller bezig (gemma-3-4b-it-Q4_K_M): Ik ben Qwen3-4B-Q4_K_M, het brein van het rek.
  - ✓ **brein weg**: brein gestopt: ja; HTTP 200 in 71.9 s, invaller weg (gemma-3-4b-it-Q4_K_M): Ik ben Qwen3-4B-Q4_K_M, het brein van het rek: ik beantwoord vragen en denk na; de andere telefoons 
  - ✗ **herstel**: het brein kwam niet binnen 900 s terug

## Eerste woord (vaste meting, nieuwste)
- 26-12 02:38 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.5 tok/s (1498 tokens) | schrijven 4.56 tok/s (middelste van 3, spreiding 0.19) | eerste woord 85.5 s, met cache 0.2 s | nieuwe vraag 2.2 s (24 tokens gelezen) | belasting 
- 26-12 02:41 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.1 tok/s (1498 tokens) | schrijven 4.40 tok/s (middelste van 3, spreiding 0.72) | eerste woord 87.5 s, met cache 0.3 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 19.45; klok grote kern 
- opwarmen: 26-12 02:37 | 388 tokens gelezen in 15.6 s (bewaard in 106.4 s)
- opwarmen: 26-12 02:44 | 399 tokens gelezen in 17.4 s (teruggezet uit het bestand in 0.6 s)

## Hoe druk is de computer
- Deze computer: belasting 2,03 (2 kernen); vrij 5733 MB; gestart 1695 per minuut; drukste: bash, adb, tailscale
- versie van ARTEMIS: d7889bae4d7d
- Zwaarste lussen (rekentijd en starts per minuut, laatste 10 min): beheerder 1,3 s, 0,5x; starts-wie 1,1 s, 0,1x; overname-tik 0,9 s, 0,9x; kanaal-tik 0,7 s, 0,9x; scan 0,7 s, 0,2x; stand-tik 0,6 s, 0,1x; poort-herstel 0,5 s, 1,9x; wifi-wachter-tik 0,4 s, 0,2x; brein-proefbank 0,4 s, 0,2x; brein-beheer 0,3 s, 0,1x (alle afgelopen opdrachten samen 10,9 s, 13,9x)
- Nieuwe processen per minuut, laatste 10 min: 1633; waarvan vier of meer tegelijk 1395 (67% van de tijd); beheerder + brein-proefbank + scan 146 (16% van de tijd); beheerder + scan 43 (4% van de tijd); beheerder + poort-herstel + scan 21 (3% van de tijd); beheerder + brein-proefbank 12 (5% van de tijd); beheerder + brein-meet + toets-tik 11 (3% van de tijd); beheerder + brein-proefbank + poort-herstel 5 (2% van de tijd) (de console zelf: 17 draadjes en 13 programma's per minuut)
- Starts per opdracht (gezien in 78 s): waakhond 346 in 1x, beheerder 295 in 1x, overname-tik 193 in 1x, brein-motor-tik 116 in 1x, andere programma's 69 in 4x, poort-herstel 55 in 2x, brein-proefbank 48 in 1x, scan 38 in 1x, controle-waak 34 in 1x, waakbewaker 27 in 1x, adb-server 26 in 1x, kanaal-tik 25 in 2x, console 19 in 1x, klaarzetten-auto 16 in 2x; niet gezien 94; samen 1489
- Zwaarste blijvende processen (rekentijd per minuut, laatste 9 min): console 11,6 s, 41 nu; waakhond 2,7 s, 3 nu; tailscaled 1,5 s, 1 nu; overig 1,1 s, 37 nu; brug 0,8 s, 9 nu
- ARTEMIS-werk verdeeld (rekentijd per minuut): klaar werk 10,5 s, 0 nu; webserver 0,4 s, 2 nu; lus start-stil 0,3 s, 3 nu; proef 0,2 s, 5 nu; lus beheerder 0,1 s, 6 nu; lus scan 0,1 s, 3 nu; lus overname-tik 0,1 s, 7 nu; andere opdracht 0,1 s, 3 nu
- Nieuwe starts naar naam (steekproef 6 s, per minuut): bash 1358, ander (draadje) 559, adb 479, timeout 439, tr 130, ander 120, head 70, python3 70, curl 50; gemist 5132; samen 8587

## Rollen en hun snelheid (uit vragen die toch al gesteld zijn)
| rol | model | MB vrij | lezen tok/s | schrijven tok/s | draden | eigen motor JARVIS |
|---|---|---|---|---|---|---|
| brein | Qwen3-4B-Q4_K_M | 1805 | 22,9 | 12,4 | 4 | uit |
| controle | gemma-3-1b-it-Q4_K_M | 931 | 24,7 | 11,5 | 2 | uit |
| verdeler | Qwen3.5-0.8B-Q4_0 | - | 86,9 | 16,6 | 2 | uit |
| bibliothecaris | embeddinggemma-300M-Q8_0 | 702 | - | - | - | - |
- brein: draait nu Qwen3-4B-Q4_K_M op zijn eigen telefoon

## Vragen die niet vlot door het brein gingen (nooit de vraag zelf)
- 25-12 11:01 | het brein las eerst alles opnieuw (30 s) | het brein antwoordde zelf
- eigen motor van JARVIS op de brein-telefoon: uit (nagekeken 26-12 02:47)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- 24-12 02:11 tot 12:31 (10 u 19 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)

## Laatste fout
- 14:47:52 Brein: de server was weg op de telefoon. Laatste teken van de server 0 min geleden (zonder vragen schrijft hij niets, dus hij kan later gestopt zijn); telefoon aan sinds 20063 min; adb op de telefoon gestart 11039 min geleden; 4992 MB vrij. Oorzaak volgens de telefoon: door ARTEMIS zelf ges

## Laatste regels over de rollen
- 02:12:30 Beheerder (het brein): rek-herstel -- telefoon JARVIS antwoordt niet, telefoon <toestel> is weg (296 rondes), eigenaar is al gevraagd. De vaste regel is het eens; ik voer het uit.
- 02:20:02 Brein: het terugzetten van het grote model is niet begonnen (geen spoor van een start); ik probeer het opnieuw.
- 02:22:41 Beheerder (vaste regel, de feiten zijn niet veranderd): rek-herstel.
- 02:32:22 Brein: het draaide op het kleine model Qwen3-1.7B-Q4_K_M.gguf, en Qwen3-4B-Q4_K_M.gguf past weer (4207 MB vrij te maken); de rol wordt opnieuw opgezet met het grote.
- 02:34:50 Beheerder (het brein) koos jarvis-waak, de vaste regel zegt rek-herstel; niets gedaan.

## Laatste start van het brein
- 26-12 02:33, klaar: Het brein draait op een telefoon (context 4096; 4850 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 02:32:24 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 26-12 02:33):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 25-12 14:29):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart verdeler (log van 21-12 14:06):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart bibliothecaris (log van 25-12 11:18):   11:17:22   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   11:18:14 adb ziet nu: <adres>=device <adres>=device <adres>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 25-12 12:43):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- eigen werk van het brein, laatste etmaal: 44 min (nakijken 17, taken 11, verslag 13, overig 0); laatste uur 3 min
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 25-12 22:27 brein nee, regel ja; 25-12 22:38 brein nee, regel ja; 25-12 22:49 brein nee, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 100% beantwoord, 45% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
  - laatst gevraagd 09-12 01:50, dit cijfer is van toen
- de stand nakijken: laatste 20 keer 95% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 26-12 00:31 brein in-orde, regel probleem; 26-12 01:12 brein in-orde, regel probleem; 26-12 02:16 brein in-orde, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 20 keer, 95% beantwoord, 40% eens
- de papierhandel bijstellen: laatste 20 keer 80% beantwoord, 75% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 23-12 23:09 brein geen-antwoord, regel niets; 25-12 01:03 brein grid-voorzichtig, regel niets; 25-12 14:47 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 27.8, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatst gevraagd 19-12 23:57, dit cijfer is van toen
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 90% beantwoord, 90% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 23-12 14:01 brein geen-antwoord, regel nee; 24-12 14:56 brein geen-antwoord, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
  - laatst gevraagd 17-12 22:27, dit cijfer is van toen; nu niet gevraagd: de kandidaat is de huidige instelling, er valt niets te kiezen
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 85% beantwoord, 75% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 22-12 06:55 brein geen-antwoord, regel nee; 22-12 08:21 brein geen-antwoord, regel nee; 22-12 09:52 brein geen-antwoord, regel nee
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
- 26-12 02:47: 76 van 76 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- gelezen uit: een gedeelde Drive-map; nieuwste bestand daar: 3 uur oud
- kaartje van de Chromebook (133 uur geleden gemeten): 0 MB vrij; 22 bestanden van ARTEMIS op te ruimen (23326 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 26-12 02:43
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 2,5% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 28,1% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 27.8, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- stand volgens het brein: in-orde -- De telefoon een telefoon heeft een rij-code en JARVIS antwoordt in orde. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/20/5; laatste twee jaar -17.2% per jaar, val -36.1% tegen -2.4% per jaar, val -14.0%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 4.5% per jaar, val -7.1%, vast blijven 2.8% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -5.6% per jaar, val -28.7%, vast blijven -0.1% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 955.98 nepgeld, vandaag: trend-50-200 (vaste regel: kas), 18 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Spellen op de rektelefoons (Linieslag, Havenoorlog)
- bibliothecaris-1 linie-austerlitz: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; beeld Laag, detail 32 px, scherpte 1.5, : 60 beelden/s (traagste 10% 24.9 ms); vloeiend op beeld Laag, detail 32 px, scherpte 1.5,  (gemeten 23-12 06:41)
- bibliothecaris-1 linie-bunkerhill: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; beeld Laag, detail 32 px, scherpte 1.5, : 60 beelden/s (traagste 10% 24.9 ms); vloeiend op beeld Laag, detail 32 px, scherpte 1.5,  (gemeten 23-12 06:41)
- bibliothecaris-1 oorlog-friesland: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail auto, stijl echt: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail auto, stijl echt (gemeten 23-12 06:41)

## YouTube
- vandaag (2026-12-26): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend
- voorraad: 0 dag(en) video klaar; onder de drie dagen moeten er goedgekeurde video's bij

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 26-12 02:47
- rektelefoons bereikbaar: 3 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- controle wordt waargenomen door een opvolger, sinds 25-12 14:28
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: De controle draait op een telefoon (context 2048; 1531 MB vrij bij het starten).
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De verdeler draait op een telefoon (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
  - de waakhond (26-12 02:47): de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
  - de overname (26-12 02:47): de telefoon van deze rol doet nu een hogere rol
- 26-12 01:19:03 | het model voor brein staat klaar op opvolger 2 (Qwen3-4B-Q4_K_M.<toestel>).
- 26-12 01:19:11 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 26-12 01:19:18 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- een les, de snelheidsmeting
- laatste regel in het logboek: 02:42:30 Modelproef: LFM2.5-8B-A1B-Q4_K_M.gguf is nog niet binnen; de volgende keer verder (het bestand kon niet worden weggeschreven (de opslag is vol, of dit bestand is te groot voor dit kaartje)). Het brein bleef gewoon draaien; over 6 uur opnieuw.