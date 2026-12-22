# Stand van het rek

Gemaakt 22-12-2026 21:31 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- controle: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 444 GB vrij (nagekeken 22-12 21:31)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5715 MB vrij van 16384 MB (logboeken van ARTEMIS samen 22 MB)
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (22-12 18:08): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 5 telefoons

## Verdeler: geheugen
- 1542 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 22-12 09:34)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 22-12 18:37: 8 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding, geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 36.0 s, bron brein, kennis op betekenis, 4.89 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis
  - ✓ **brein bezig**: HTTP 200 in 30.8 s, invaller bezig (gemma-3-4b-it-Q4_K_M): Ik ben Qwen3-4B-Q4_K_M, het brein van het rek.
  - ✗ **brein weg**: brein gestopt: NEE; HTTP 200 in 51.9 s, invaller weg (gemma-3-4b-it-Q4_K_M): Ik ben Qwen3-4B-Q4_K_M, het brein van het rek: ik beantwoord vragen en denk na; de andere telefoons 
  - ✓ **herstel**: het brein is na 432 s vanzelf terug (de waakhond, zonder internet)

## Eerste woord (vaste meting, nieuwste)
- 22-12 21:14 | Qwen3-4B-Q4_K_M.gguf, kernen onbekend, llama.cpp basis, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (RemoteDisconnected)
- 22-12 21:27 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 16.6 tok/s (1495 tokens) | schrijven 3.86 tok/s (middelste van 3, spreiding 0.65) | eerste woord 89.9 s, met cache 0.3 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 17.43; klok grote kern 
- opwarmen: 22-12 21:17 | 1 tokens gelezen in 0.2 s (teruggezet uit het bestand in 0.3 s)
- opwarmen: 22-12 21:28 | 395 tokens gelezen in 16.4 s (bewaard in 0.1 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- geen sinds de wachter er is

## Laatste fout
- 21:15:32 Brein: de server was weg op de telefoon. Laatste teken van de server 0 min geleden; telefoon aan sinds 16131 min; adb op de telefoon gestart 6 min geleden; 4762 MB vrij. Oorzaak volgens de telefoon: van buiten gestopt, zonder foutregel in het logboek (de telefoon zelf of een herstelstap).

## Laatste regels over de rollen
- 21:14:41 Brein: de server draaide nog niet vast op de grote kernen; opnieuw gestart (grote kernen, een vak).
- 21:14:57 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (3 keer sinds de vorige melding).
- 21:15:25 Bibliothecaris: de server was weg op de telefoon. Laatste teken van de server 69 min geleden; telefoon aan sinds 16129 min; adb op de telefoon gestart 0 min geleden; 2852 MB vrij. Oorzaak volgens de telefoon: de server brak zelf af (een afbreekregel in zijn logboek).
- 21:15:32 Brein: de server was weg op de telefoon. Laatste teken van de server 0 min geleden; telefoon aan sinds 16131 min; adb op de telefoon gestart 6 min geleden; 4762 MB vrij. Oorzaak volgens de telefoon: van buiten gestopt, zonder foutregel in het logboek (de telefoon zelf of een herstelstap).
- 21:22:02 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.

## Laatste start van het brein
- 22-12 21:15, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 17:44:20   Rek via Tailscale: 4 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- herstart brein (log van 22-12 10:12):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 22-12 09:36):   09:36:33   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   09:36:33 adb ziet nu: <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart verdeler (log van 21-12 14:06):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart bibliothecaris (log van 22-12 14:43):   14:42:59   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   14:43:00 adb ziet nu: <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 22-12 15:08):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 60% beantwoord, 60% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 22-12 09:14 brein geen-antwoord, regel ja; 22-12 09:25 brein geen-antwoord, regel ja; 22-12 09:36 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 60% beantwoord, 60% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 90% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 22-12 07:38 brein let-op, regel probleem; 22-12 08:32 brein let-op, regel probleem; 22-12 09:04 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 18 keer, 94% beantwoord, 72% eens
- de papierhandel bijstellen: laatste 20 keer 70% beantwoord, 55% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 22-12 05:40 brein trend-voorzichtig, regel niets; 22-12 07:59 brein trend-voorzichtig, regel niets; 22-12 14:42 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 38.6, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 90% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 22-12 07:49 brein ja, regel nee; 22-12 08:53 brein ja, regel nee; 22-12 09:58 brein geen-antwoord, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 55% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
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
- 22-12 21:29: 64 van 64 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- kaartje van de Chromebook (56 uur geleden gemeten): 0 MB vrij; 22 bestanden van ARTEMIS op te ruimen (23326 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 22-12 21:29
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 13% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 36,1% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 38.6, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt daalt: in kas (spot, geen hefboom, niet short)
  - markt: omlaag; strategie: kas; score 0 (drempel 60)
- stand volgens het brein: geen-antwoord -- URLError (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): Claude Code is al uren stil terwijl de werklijst nog open een telefoonsen heeft: pak de volgende een telefoon van de werklijst.

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/20/5; laatste twee jaar -17.4% per jaar, val -36.3% tegen -2.0% per jaar, val -14.0%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 2.4% per jaar, val -7.1%, vast blijven 1.9% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -4.0% per jaar, val -26.7%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 14 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Spellen op de rektelefoons (Linieslag, Havenoorlog)
- bibliothecaris-1 linie-austerlitz: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; beeld Laag, detail 32 px, scherpte 1.5, : 60 beelden/s (traagste 10% 16.7 ms); vloeiend op beeld Laag, detail 32 px, scherpte 1.5,  (gemeten 22-12 18:51)
- bibliothecaris-1 linie-bunkerhill: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; beeld Laag, detail 32 px, scherpte 1.5, : 60 beelden/s (traagste 10% 16.7 ms); vloeiend op beeld Laag, detail 32 px, scherpte 1.5,  (gemeten 22-12 18:51)
- bibliothecaris-1 oorlog-friesland: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail auto, stijl echt: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail auto, stijl echt (gemeten 22-12 18:51)

## YouTube
- vandaag (2026-12-22): 0 video ingepland voor het tijdstip uit de lijst, 5 mislukt, 0 onzeker; nog 2 vrijgegeven en wachtend
- volgende video vanzelf: 2026-12-23 18:00 (de upload begint in het uur ervoor, alleen op de Cat; die hoort dan aan adb te hangen)
- de YouTube-app vroeg om in te loggen: de eigenaar logt zelf in op de telefoon

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 22-12 21:29
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 3 van 3 (brein, controle, verdeler)
- 22-12 17:15:04 | het model voor brein staat klaar op opvolger 1 (Qwen3-4B-Q4_K_M.<toestel>).
- 22-12 17:15:07 | het model voor brein staat klaar op opvolger 2 (Qwen3-4B-Q4_K_M.<toestel>).
- 22-12 17:15:17 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 21:29:25 Bijgewerkt vanaf de site (http 200).