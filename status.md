# Stand van het rek

Gemaakt 25-12-2026 22:46 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- controle: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- verdeler: nee -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS); waakhond: de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> offline

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 443 GB vrij (nagekeken 25-12 22:45)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5428 MB vrij van 16384 MB (logboeken van ARTEMIS samen 24 MB)
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (25-12 18:59): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 4 telefoons

## Verdeler: geheugen
- 1542 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 22-12 09:34)

## Leesproef
- 12:26:25 Leesproef: alle kernen scheelt te weinig of schrijft trager (lezen 16.1 tegen 17.2, schrijven 4.13 tegen 4.43 tok/s); niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 24-12 00:21: 9 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
- Dagproef 25-12 21:53: 2 van 6 goed (het brein bleef draaien).
- Dagcijfer: vandaag 100% van de tijd antwoordde een model, 91% het brein zelf; gisteren 100% van de tijd antwoordde een model, 95% het brein zelf.
- Dagproef: 0 van 7 nachten groen op een rij.
- Laatste dagproef (25-12): niet goed: brein (fout 2), verdeler valt in (geen antwoord 3), verdeler noemt zichzelf goed (geen antwoord), controle keurt (goed antwoord: twijfel door de code).
- Zelfstandig: nog niet; dagen boven 95%: 1 van 7, weekproef nog niet groen.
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
- 25-12 15:00 | Qwen3-1.7B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock --ctx-checkpoints 3 | lezen 45.7 tok/s (1498 tokens) | schrijven 10.47 tok/s (middelste van 3, spreiding 0.45) | eerste woord 32.8 s, met cache 0.1 s | nieuwe vraag 0.9 s (24 token
- 25-12 19:26 | Qwen3-1.7B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 49.5 tok/s (1498 tokens) | schrijven 10.98 tok/s (middelste van 3, spreiding 0.07) | eerste woord 30.3 s, met cache 0.1 s | nieuwe vraag 0.7 s (24 tokens gelezen) | belasti
- opwarmen: 25-12 22:40 | 10 tokens gelezen in 0.2 s
- opwarmen: 25-12 22:46 | 1 tokens gelezen in 0.1 s

## Hoe druk is de computer
- Deze computer: belasting 2,37 (2 kernen); vrij 5849 MB; gestart 1739 per minuut; drukste: tailscaled, tailscale, bash
- versie van ARTEMIS: 0a4b76dd379e
- Zwaarste lussen (rekentijd en starts per minuut, laatste 10 min): beheerder 1,4 s, 0,3x; overname-tik 1,4 s, 0,9x; kanaal-tik 1,1 s, 0,9x; starts-wie 1,0 s, 0,1x; scan 0,7 s, 0,2x; brein-beheer 0,6 s, 0,1x; stand-tik 0,6 s, 0,2x; brein-motor-tik 0,5 s, 0,5x; youtube-tik 0,5 s, 0,2x; poort-herstel 0,5 s, 1,8x (alle afgelopen opdrachten samen 13,0 s, 13,9x)
- Nieuwe processen per minuut, laatste 10 min: 1709; waarvan vier of meer tegelijk 1059 (27% van de tijd); beheerder + scan 241 (38% van de tijd); beheerder + poort-herstel + scan 174 (22% van de tijd); beheerder + brein-beheer + scan 136 (3% van de tijd); beheerder + scan + stand-tik 32 (1% van de tijd); beheerder + poort-herstel 27 (3% van de tijd); beheerder 15 (4% van de tijd); beheerder + overname-klaarzet + scan 12 (1% van de tijd); scan 10 (1% van de tijd) (de console zelf: 18 draadjes en 14 programma's per minuut)
- Starts per opdracht (gezien in 78 s): stand-tik 479 in 1x, andere programma's 294 in 7x, waakhond 264 in 1x, overname-tik 188 in 1x, scan 105 in 2x, controle-waak 100 in 1x, brein-waak 99 in 1x, brein-motor-tik 92 in 1x, beheerder 89 in 2x, bibliothecaris-waak 85 in 1x, brein-meet 85 in 1x, jarvis-waak 81 in 1x, kanaal-tik 51 in 2x, poort-herstel 29 in 3x; niet gezien 467; samen 2616
- Zwaarste blijvende processen (rekentijd per minuut, laatste 9 min): console 14,5 s, 35 nu; waakhond 3,4 s, 2 nu; tailscaled 2,4 s, 1 nu; overig 2,0 s, 37 nu; brug 1,2 s, 9 nu
- ARTEMIS-werk verdeeld (rekentijd per minuut): klaar werk 13,2 s, 0 nu; lus beheerder 0,5 s, 6 nu; webserver 0,4 s, 2 nu; lus start-stil 0,4 s, 3 nu; andere opdracht 0,1 s, 13 nu; lus scan 0,1 s, 3 nu; lus jarvis-waak 0,1 s, 1 nu; lus overname-tik 0,1 s, 7 nu
- Nieuwe starts naar naam (steekproef 6 s, per minuut): bash 1728, adb 460, timeout 460, tr 290, head 200, python3 130, ander 110, grep 110, sed 70; gemist 3187; samen 6984

## Rollen en hun snelheid (uit vragen die toch al gesteld zijn)
| rol | model | MB vrij | lezen tok/s | schrijven tok/s | draden | eigen motor JARVIS |
|---|---|---|---|---|---|---|
| brein | Qwen3-1.7B-Q4_K_M | 3290 | 70,3 | 2,0 | 4 | uit |
| controle | gemma-3-1b-it-Q4_K_M | 931 | 25,4 | 11,5 | 2 | uit |
| verdeler | Qwen3.5-0.8B-Q4_0 | - | 86,9 | 16,6 | 2 | uit |
| bibliothecaris | embeddinggemma-300M-Q8_0 | 675 | - | - | - | - |
- brein: draait nu Qwen3-1.7B-Q4_K_M op zijn eigen telefoon; kleiner dan gewoon: het grote model staat niet heel op de telefoon

## Vragen die niet vlot door het brein gingen (nooit de vraag zelf)
- 25-12 11:01 | het brein las eerst alles opnieuw (30 s) | het brein antwoordde zelf
- eigen motor van JARVIS op de brein-telefoon: uit (nagekeken 25-12 22:45)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- 24-12 02:11 tot 12:31 (10 u 19 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)

## Laatste fout
- 14:47:52 Brein: de server was weg op de telefoon. Laatste teken van de server 0 min geleden (zonder vragen schrijft hij niets, dus hij kan later gestopt zijn); telefoon aan sinds 20063 min; adb op de telefoon gestart 11039 min geleden; 4992 MB vrij. Oorzaak volgens de telefoon: door ARTEMIS zelf ges

## Laatste regels over de rollen
- 21:45:37 Beheerder (het brein): fysiek -- telefoon <toestel> is 167 rondes weg, dus moet de eigenaar hem bekijken. De vaste regel is het eens; ik voer het uit.
- 21:45:37 Beheerder (lokale AI): 1 telefoon(s) aan de eigenaar gemeld om fysiek te bekijken.
- 21:56:39 Beheerder (het brein): rek-herstel -- telefoon <toestel> is 172 rondes weg en eigenaar is al gevraagd. De vaste regel is het eens; ik voer het uit.
- 22:07:10 Beheerder (vaste regel, het brein beantwoordt nu een gewone vraag): rek-herstel.
- 22:17:19 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).

## Laatste start van het brein
- 25-12 14:48, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 12:16:32 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 25-12 12:17):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 25-12 14:29):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart verdeler (log van 21-12 14:06):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart bibliothecaris (log van 25-12 11:18):   11:17:22   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   11:18:14 adb ziet nu: <adres>=device <adres>=device <adres>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 25-12 12:43):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- eigen werk van het brein, laatste etmaal: 45 min (nakijken 17, taken 9, verslag 14, overig 3); laatste uur 1 min
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 50% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 25-12 22:17 brein nee, regel ja; 25-12 22:27 brein nee, regel ja; 25-12 22:38 brein nee, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 100% beantwoord, 50% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
  - laatst gevraagd 09-12 01:50, dit cijfer is van toen
- de stand nakijken: laatste 20 keer 95% beantwoord, 55% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 25-12 20:24 brein in-orde, regel probleem; 25-12 21:06 brein in-orde, regel probleem; 25-12 21:38 brein in-orde, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 20 keer, 95% beantwoord, 55% eens
- de papierhandel bijstellen: laatste 20 keer 80% beantwoord, 70% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 23-12 23:09 brein geen-antwoord, regel niets; 25-12 01:03 brein grid-voorzichtig, regel niets; 25-12 14:47 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 29.5, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatst gevraagd 19-12 23:57, dit cijfer is van toen
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 85% beantwoord, 75% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 22-12 09:58 brein geen-antwoord, regel nee; 23-12 14:01 brein geen-antwoord, regel nee; 24-12 14:56 brein geen-antwoord, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
  - laatst gevraagd 17-12 22:27, dit cijfer is van toen; nu niet gevraagd: de kandidaat is de huidige instelling, er valt niets te kiezen
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 80% beantwoord, 70% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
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
- 25-12 22:44: 65 van 65 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- kaartje van de Chromebook (129 uur geleden gemeten): 0 MB vrij; 22 bestanden van ARTEMIS op te ruimen (23326 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 25-12 22:37
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 3,5% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 29,3% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 29.5, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- stand volgens het brein: in-orde -- De telefoon een telefoon heeft een rij-code en JARVIS antwoordt in orde. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): een rektelefoon moet fysiek bekeken worden

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/15/5; laatste twee jaar -17.4% per jaar, val -36.3% tegen -1.9% per jaar, val -10.7%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 4.3% per jaar, val -7.1%, vast blijven 2.7% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -5.3% per jaar, val -28.7%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 956.74 nepgeld, vandaag: trend-50-200 (vaste regel: kas), 17 dagen gespeeld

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
- vandaag (2026-12-25): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend
- voorraad: 0 dag(en) video klaar; onder de drie dagen moeten er goedgekeurde video's bij

## Overname en niveau van slimheid
- niveau: klein (Klein model: het brein draait op zijn eigen telefoon, met een kleiner model dan gewoon.) -- gemeten 25-12 22:46
- rektelefoons bereikbaar: 3 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- controle wordt waargenomen door een opvolger, sinds 25-12 14:28
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: De controle draait op een telefoon (context 2048; 1531 MB vrij bij het starten).
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De verdeler draait op een telefoon (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
  - de waakhond (25-12 22:45): de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
  - de overname (25-12 22:46): de telefoon van deze rol doet nu een hogere rol
- 25-12 19:17:31 | het model voor brein staat klaar op opvolger 2 (Qwen3-4B-Q4_K_M.<toestel>).
- 25-12 19:17:39 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 25-12 19:17:45 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 22:40:47 Bijgewerkt vanaf de site (http 200).