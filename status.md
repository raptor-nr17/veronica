# Stand van het rek

Gemaakt 30-12-2026 20:59 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: teruggegeven zonder gat; waakhond: de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 433 GB vrij (nagekeken 30-12 20:59)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 6112 MB vrij van 16384 MB (logboeken van ARTEMIS samen 26 MB)
- waarvan ARTEMIS: 242 MB dat kan groeien (de grens is 1500 MB) en 1242 MB programma's; de rest is Linux zelf en de eigen bestanden: 8787 MB
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte
- Verhuisd naar het kaartje: 7 bestanden, samen 591 MB (nu 2, 136 MB). Laatste controle 30-12 04:38.
- 1 bestand(en) bleven op de Linux-schijf: misschien een sleutel erin, of er staat al iets anders met die naam op het kaartje.
- Snelheid (29-12): kaartje schrijft 18.1 en leest 74.2 MB per seconde, 213 kleine beetjes per seconde; de Linux-schijf 109.7, 222.1 en 384.
- De schijf van de Chromebook zelf (gemeten via een gedeelde map): 12 van 49 GB vrij.
- Reservekopie op een telefoon: 2 stuks, op slot, helemaal teruggelezen en gelijk (30-12 04:38).
- Filmstand: aan sinds 30-12 20:43.

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (30-12 17:23): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 4 telefoons

## Verdeler: geheugen
- 1330 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 26-12 13:12)

## Leesproef
- gedaan (de uitslag staat niet meer in het logboek)

## Zelfstandigheidsproef
- Zelfstandigheidsproef 24-12 00:21: 9 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
- Dagproef 30-12 09:15: 5 van 6 goed (het brein bleef draaien). Nagerekend: 7 van 9 antwoorden klopten.
- Dagcijfer: vandaag 100% van de tijd antwoordde een model, 100% het brein zelf; gisteren 99% van de tijd antwoordde een model, 99% het brein zelf.
- Dagproef: 0 van 7 nachten groen op een rij.
- Laatste dagproef (30-12): niet goed: verdeler valt in (fout 2).
- Nagerekend in die proef: 7 van 9 antwoorden klopten.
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
- 30-12 09:50 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.2 tok/s (1495 tokens) | schrijven 3.34 tok/s (middelste van 3, spreiding 2.12) | eerste woord 86.8 s, met cache 0.3 s | nieuwe vraag 2.5 s (24 tokens gelezen) | belasting 
- 30-12 15:56 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.5 tok/s (1495 tokens) | schrijven 4.47 tok/s (middelste van 3, spreiding 0.11) | eerste woord 85.6 s, met cache 0.2 s | nieuwe vraag 2.2 s (24 tokens gelezen) | belasting 
- opwarmen: 30-12 20:52 | 1 tokens gelezen in 0.2 s
- opwarmen: 30-12 20:58 | 10 tokens gelezen in 0.9 s
- gewone vragen, de laatste 1: gemiddeld 380 van de 380 tokens van de vaste tekst uit de cache (100%); 0 keer bijna alles opnieuw gelezen

## Hoe druk is de computer
- Deze computer: belasting 1,75 (2 kernen); vrij 5833 MB; gestart 953 per minuut; vaste rekensom 4,9 ms; door ChromeOS ingehouden 4%; drukste: python3, bash, tailscaled
- versie van ARTEMIS: 3a9475340ca3
- Zwaarste lussen (rekentijd en starts per minuut, laatste 10 min): scan 0,9 s, 0,4x; brein-beheer 0,9 s, 0,1x; kanaal-tik 0,8 s, 0,8x; overname-tik 0,8 s, 0,8x; stand-tik 0,6 s, 0,1x; versie-kijk 0,4 s, 0,9x; wifi-wachter-tik 0,4 s, 0,2x; klaarzetten-auto 0,3 s, 0,9x; brein-motor-tik 0,3 s, 0,4x; jarvis-waak 0,2 s, 0,3x (alle afgelopen opdrachten samen 9,0 s, 11,7x)
- Nieuwe processen per minuut, laatste 10 min: 917; waarvan niets bezig 10 (16% van de tijd); vier of meer tegelijk 778 (27% van de tijd); brein-beheer + scan 59 (15% van de tijd); scan 40 (32% van de tijd); scan + stand-tik 16 (1% van de tijd); brein-beheer + scan + zelfronde 8 (1% van de tijd); meld-tik + scan 4 (2% van de tijd); brein-beheer + scan + stand-tik 1 (1% van de tijd); brein-beheer 0 (5% van de tijd) (de console zelf: 19 draadjes en 12 programma's per minuut)
- Starts per opdracht (gezien in 78 s): achtergebleven werk 1013 in 3x, console 356 in 1x, overname-tik 112 in 1x, jarvis-waak 76 in 1x, klaarzetten-auto 54 in 2x, scan 50 in 1x, stand-tik 48 in 1x, kanaal-tik 47 in 2x, verhuis-tik 45 in 1x, versie-kijk 45 in 2x, controle-proef-tik 43 in 1x, brein-meet 38 in 1x, f8-poort-tik 35 in 1x, overig werk 35 in 1x; de hele computer 921; niet gezien 2236; samen 4371; achtergebleven: tailscale 65, ander 1, socat 1
- Zwaarste blijvende processen (rekentijd per minuut, laatste 10 min): console 9,6 s, 17 nu; waakhond 7,4 s, 1 nu; tailscaled 1,6 s, 1 nu; brug 1,0 s, 12 nu; adb-server 0,7 s, 1 nu
- ARTEMIS-werk verdeeld (rekentijd per minuut): klaar werk 9,0 s, 0 nu; lus start-stil 0,4 s, 3 nu; webserver 0,3 s, 2 nu; lus scan 0,2 s, 3 nu; andere opdracht 0,1 s, 2 nu
- Nieuwe starts naar naam (steekproef 6 s, per minuut): bash 270, python3 80, tr 50, curl 40, head 30, adb 10, awk 10, sed 10, timeout 10; gemist 450; samen 959

## Schermenwand
- laatste opdracht in 27,9 s op 1 van 5 telefoons (5889 min geleden); een foto gemiddeld 4,7 s en 325 KB (50 foto's)

## Rollen en hun snelheid (uit vragen die toch al gesteld zijn)
| rol | model | MB vrij | lezen tok/s | schrijven tok/s | draden | eigen motor JARVIS |
|---|---|---|---|---|---|---|
| brein | Qwen3-4B-Q4_K_M | 2224 | 13,5 | 4,9 | 4 | uit |
| controle | gemma-3-4b-it-Q4_K_M | - | 20,5 | 4,7 | 4 | uit |
| verdeler | Qwen3.5-0.8B-Q4_0 | 877 | 84,9 | 16,5 | 2 | uit |
| bibliothecaris | embeddinggemma-300M-Q8_0 | 2466 | - | - | - | - |
- brein: draait nu Qwen3-4B-Q4_K_M op een opvolger

## Vragen die niet vlot door het brein gingen (nooit de vraag zelf)
- 25-12 11:01 | het brein las eerst alles opnieuw (30 s) | het brein antwoordde zelf
- 28-12 08:02 | het brein las eerst alles opnieuw (21 s) | het brein antwoordde zelf
- eigen motor van JARVIS op de brein-telefoon: uit (nagekeken 30-12 20:59)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- 24-12 02:11 tot 12:31 (10 u 19 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 26-12 19:22 tot 21:23 (26 u 0 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)
- 29-12 21:04 tot 21:24 (20 min): Linux was uit en is opnieuw opgestart (de Chromebook herstartte, of ChromeOS zette Linux uit)

## Laatste fout
- 16:43:47 Wingman: het werkje bron lukte niet (het brein antwoordde niet uit het lijstje).

## Laatste regels over de rollen
- 11:20:03 Brein: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 11:20:03 Controle: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (2 keer sinds de vorige melding).
- 11:20:03 Verdeler: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (3 keer sinds de vorige melding).

## Laatste start van het brein
- 30-12 20:45, klaar: Het brein draait op een telefoon (context 4096; 5105 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 20:43:56 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 30-12 20:45):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 25-12 14:29):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart verdeler (log van 26-12 14:33):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart bibliothecaris (log van 26-12 18:05):   18:05:22   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   18:05:23 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 26-12 13:15):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- eigen werk van het brein, laatste etmaal: 75 min (nakijken 26, taken 30, verslag 12, overig 7); laatste uur 4 min
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 100% beantwoord, 100% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
  - laatst gevraagd 09-12 01:50, dit cijfer is van toen
- de stand nakijken: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - sinds de vraag aangepast werd (08-12 01:16): 20 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- de range-grid kiezen: nog niet gemeten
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
- 30-12 20:56: 100 van 100 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- gelezen uit: een gedeelde Drive-map; nieuwste bestand daar: 0 uur oud

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 30-12 20:54
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 1,3% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 29,4% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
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
- 894.42 nepgeld, vandaag: trend-50-200 (vaste regel: kas), 22 dagen gespeeld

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
- niveau: vol (Vol model: een opvolger neemt het brein waar, met hetzelfde model.) -- gemeten 30-12 20:59
- rektelefoons bereikbaar: 3 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- brein wordt waargenomen door een opvolger, sinds 30-12 20:43
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op een telefoon (context 4096; 5105 MB vrij bij het starten).
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De controle draait op een telefoon (vanzelf herstart).; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
  - de waakhond (30-12 20:59): de telefoon doet nu een hogere rol, deze rol ligt met opzet stil
  - de overname (30-12 20:59): de telefoon van deze rol doet nu een hogere rol
- 30-12 18:54:00 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).
- 30-12 20:43:55 | bij het wegvallen van brein: de eigen telefoon is niet op adb; laatste controle: geen doorsturing op deze computer (verbinding geweigerd).
- 30-12 20:43:55 | brein was 244 s weg; de opvolger een telefoon neemt het over (met het model dat daar klaar staat).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 20:56:40 Wingman: de eigenaar is terug; ik geef het terug. Welkom terug. Ik heb 1928 minuten overgenomen: 10 werkje(s) af op het rek (advies), 1 nieuwe vraag/vragen voor jou. Geldronde: vast: de adressen van de site staan nog niet in de console (Geldronde); de laatste video is 262 uur geleden geplaa