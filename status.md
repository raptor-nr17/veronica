# Stand van het rek

Gemaakt 21-12-2026 02:17 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- controle: nee -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- verdeler: nee -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: de telefoon zwijgt helemaal (geen hartslag op zijn laatste adres, geen antwoord): accu leeg, uit, of geen wifi
- telefoon 2: geen eigen adres bekend; op Tailscale: <adres> offline; <adres> offline; <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- telefoon 3: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- telefoon 4: geen eigen adres bekend; op Tailscale: <adres> offline; <adres> offline; <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- telefoon 5: geen eigen adres bekend; op Tailscale: <adres> offline; <adres> offline; <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- telefoon 6: geen eigen adres bekend; op Tailscale: <adres> offline; <adres> offline; <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 449 GB vrij (nagekeken 21-12 02:17)
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (20-12 21:12): nieuwe apk opgehaald: code 123
- gezien (laatste dag): code 123: 2 telefoons

## Verdeler: geheugen
- 5309 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 20-12 12:43)
- 06:57:41 Verdeler: te weinig geheugen voor Qwen3.5-0.8B-Q4_0.gguf (648 MB vrij na het vrijmaken, 707 MB nodig); de rol kiest zelf een kleiner model.

## Leesproef
- 08:23:37 Leesproef: alle kernen scheelt te weinig of schrijft trager (lezen 16.3 tegen 24.9, schrijven 5.81 tegen 5.64 tok/s); niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 20-12 09:05: 8 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris NEE
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 22.0 s, bron brein, kennis op ?, 5.37 tok/s: De controle-telefoon draait het model Gemma-3-4B-IT-Q4_K_M.

## Eerste woord (vaste meting, nieuwste)
- 20-12 13:22 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 -md Qwen3-0.6B-Q4_0.gguf | lezen 25.7 tok/s (47 tokens) | schrijven 5.73 tok/s (middelste van 3, spreiding 0.09) | eerste woord 1.8 s, met cache 0.2 s | nieuwe vraag 1.1 s (24 tokens gelezen) | belasting 1
- 20-12 13:33 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 22.7 tok/s (47 tokens) | schrijven 5.77 tok/s (middelste van 3, spreiding 0.09) | eerste woord 2.1 s, met cache 0.2 s | nieuwe vraag 1.1 s (24 tokens gelezen) | belasting 18.51; klok grote kern 2.1
- opwarmen: 20-12 13:35 | 63 tokens gelezen in 2.3 s
- opwarmen: 20-12 21:02 | 0 tokens gelezen in 0.0 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 01:57:07 Bibliothecaris: de vorige poging voor de reserve lukte niet (zie console-bibreserve-rol.log); ik probeer het opnieuw.

## Laatste regels over de rollen
- 02:14:10 Beheerder: bibliothecaris antwoordt al 29 rondes niet terwijl de telefoon er is; de rol wordt opnieuw opgezet.
- 02:14:16 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 02:14:16 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 02:14:25 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 02:14:27 Brein: brein-telefoon niet bereikbaar -- De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?

## Laatste start van het brein
- 20-12 13:21, klaar: Modelproef: Qwen3-4B-Q4_K_M.gguf
- laatste stap bij het zoeken van de telefoon: 02:17:49 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 21-12 02:14):   02:14:27 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan? |   02:14:27 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar -- De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daa
- herstart controle (log van 21-12 02:14):   02:14:16   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   02:14:16 adb ziet nu: <adres>=offline . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart verdeler (log van 21-12 02:14):   02:14:15   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   02:14:16 adb ziet nu: <adres>=offline . | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart bibliothecaris (log van 21-12 02:14):   02:14:25   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   02:14:25 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart reserve-bibliothecaris (log van 21-12 01:57):   01:57:21   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   01:57:21 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 60% beantwoord, 60% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 20-12 23:30 brein geen-antwoord, regel ja; 21-12 00:35 brein geen-antwoord, regel ja; 21-12 01:41 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 60% beantwoord, 60% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 9 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 45% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 19-12 22:11 brein geen-antwoord, regel niets; 20-12 22:57 brein geen-antwoord, regel niets; 21-12 01:08 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 44.7, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 65% beantwoord, 55% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 22:39 brein geen-antwoord, regel nee; 20-12 10:22 brein ja, regel nee; 20-12 13:20 brein ja, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 35% beantwoord, 35% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 17:25 brein geen-antwoord, regel nee; 17-12 21:27 brein geen-antwoord, regel nee; 17-12 23:04 brein geen-antwoord, regel nee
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
- 21-12 02:17: 0 van 0 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- wacht: de bibliotheek-telefoon is niet bereikbaar
- kaartje van de Chromebook (12 uur geleden gemeten): 0 MB vrij; 22 bestanden van ARTEMIS op te ruimen (23326 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 21-12 02:13
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 12,2% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 33,8% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 44.7, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt daalt: in kas (spot, geen hefboom, niet short)
  - markt: omlaag; strategie: kas; score 0 (drempel 60)
- let op: geen uurkoersen
- stand volgens het brein: probleem -- Meerdere telefoons reageren niet en rollen antwoorden niet, wat aangeeft dat er problemen zijn. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): Claude Code is al uren stil terwijl de werklijst nog open een telefoonsen heeft: pak de volgende een telefoon van de werklijst.; brein is weg en geen opvolger is bereikbaar

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/20/5; laatste twee jaar -17.8% per jaar, val -36.9% tegen -2.2% per jaar, val -14.0%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 2.7% per jaar, val -7.1%, vast blijven 2.0% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -4.6% per jaar, val -27.6%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 13 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Spellen op de rektelefoons (Linieslag, Havenoorlog)
- controle-1 linie-austerlitz: geen uitslag binnen de tijd (het spel laadde niet, of meldde niet terug)
- controle-1 linie-bunkerhill: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail 32 px, scherpte 1.5: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail 32 px, scherpte 1.5
- controle-1 oorlog-friesland: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail auto, stijl echt: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail auto, stijl echt

## YouTube
- vandaag (2026-12-21): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend

## Overname en niveau van slimheid
- niveau: regels (Alleen vaste regels en het geheugen: geen model antwoordt nu.) -- gemeten 21-12 02:16
- rektelefoons bereikbaar: 0 van 4; rollen die antwoorden: 0 van 3 (brein, controle, verdeler)
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: Modelproef: Qwen3-4B-Q4_K_M.gguf; poort: geen doorsturing op deze computer (verbinding geweigerd)
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De controle draait op S75 (context 4096; 3464 MB vrij bij het starten).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 21-12 01:25:49 | controle is 8887 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 21-12 02:15:38 | brein is 9405 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 21-12 02:16:47 | verdeler is 4877 s weg; zijn vervanger zijn de vaste regels van ARTEMIS (zonder AI), zoals gepland.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 02:16:47 Overname: verdeler is 4877 s weg; zijn vervanger zijn de vaste regels van ARTEMIS (zonder AI), zoals gepland.