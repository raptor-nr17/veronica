# Stand van het rek

Gemaakt 22-12-2026 02:17 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> offline
- telefoon 2: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 444 GB vrij (nagekeken 22-12 02:17)
- Tailscale op deze computer: veilig ingesteld (userspace-networking)
- Linux-schijf: 5925 MB vrij van 16384 MB (logboeken van ARTEMIS samen 21 MB)
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (22-12 00:07): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 5 telefoons

## Verdeler: geheugen
- 5309 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 20-12 12:43)
- 06:57:41 Verdeler: te weinig geheugen voor Qwen3.5-0.8B-Q4_0.gguf (648 MB vrij na het vrijmaken, 707 MB nodig); de rol kiest zelf een kleiner model.

## Leesproef
- 08:23:37 Leesproef: alle kernen scheelt te weinig of schrijft trager (lezen 16.3 tegen 24.9, schrijven 5.81 tegen 5.64 tok/s); niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 21-12 11:21: 6 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler ja, bibliothecaris ja
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 25.3 s, bron brein, kennis op ?, 5.55 tok/s: De controle-telefoon draait het model Gemma-3-4B-IT-Q4_K_M.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✗ **bibliothecaris**: de kennis gekozen op ?
  - ✓ **brein bezig**: HTTP 200 in 4.4 s, invaller bezig (Qwen3.5-0.8B-Q4_0): Ik ben Qwen3.5-0.8B-Q4_0.
  - ✓ **brein weg**: brein gestopt: ja; HTTP 200 in 10.0 s, invaller weg (Qwen3.5-0.8B-Q4_0): Als een taalmodel die geen brein is, is de vraag niet als een vraag naar een knie, maar als een vraa
  - ✓ **herstel**: het brein is na 150 s vanzelf terug (de waakhond, zonder internet)

## Eerste woord (vaste meting, nieuwste)
- 22-12 01:45 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 11.6 tok/s (1495 tokens) | schrijven 3.25 tok/s (middelste van 3, spreiding 0.05) | eerste woord 128.6 s, met cache 0.3 s | nieuwe vraag 5.0 s (24 tokens gelezen) | belasting 12.45; klok grote kern
- 22-12 02:08 | Qwen3-4B-Q4_K_M.gguf, kernen c0 2, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (RemoteDisconnected)
- opwarmen: 22-12 02:08 | 0 tokens gelezen in 0.0 s
- opwarmen: 22-12 02:11 | 380 tokens gelezen in 28.8 s (bewaard in 0.6 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Stiltes van ARTEMIS
- geen sinds de wachter er is

## Laatste fout
- 02:02:21 Overname: de opvolger van brein kwam niet op: klaar: Modelproef: Qwen3-4B-Q4_K_M.gguf

## Laatste regels over de rollen
- 02:14:07 Verdeler: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (5 keer sinds de vorige melding).
- 02:15:17 Controle: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (4 keer sinds de vorige melding).
- 02:16:23 Bibliothecaris: de bibliothecaris-telefoon antwoordt al 11 minuten niet; de reserve start op de controle-telefoon (eigen map en poort, de controle blijft draaien).
- 02:16:32 Brein: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (3 keer sinds de vorige melding).
- 02:16:38 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).

## Laatste start van het brein
- 22-12 02:04, klaar: Het brein draait op een telefoon (context 4096; 3494 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 02:17:51 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 22-12 02:04):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 21-12 09:58):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (wifi)). Typ nu in Veronica.
- herstart verdeler (log van 21-12 14:06):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart bibliothecaris (log van 21-12 06:02):   06:02:33   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   06:02:33 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart reserve-bibliothecaris (log van 22-12 02:16):   02:16:37   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   02:16:38 adb ziet nu: <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 25% beantwoord, 25% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 21-12 05:29 brein geen-antwoord, regel ja; 21-12 06:34 brein geen-antwoord, regel ja; 21-12 06:56 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 25% beantwoord, 25% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 55% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 11 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 60% beantwoord, 60% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 20-12 22:57 brein geen-antwoord, regel niets; 21-12 01:08 brein geen-antwoord, regel niets; 21-12 06:02 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 38.6, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 80% beantwoord, 55% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 21-12 07:29 brein ja, regel nee; 21-12 08:51 brein ja, regel nee; 21-12 09:53 brein ja, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 45% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 21:27 brein geen-antwoord, regel nee; 17-12 23:04 brein geen-antwoord, regel nee; 21-12 09:06 brein geen-antwoord, regel nee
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
- 22-12 02:16: 64 van 64 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- alles staat erop
- kaartje van de Chromebook (36 uur geleden gemeten): 0 MB vrij; 22 bestanden van ARTEMIS op te ruimen (23326 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 22-12 02:15
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 14,6% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 36,1% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 38.6, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt daalt: in kas (spot, geen hefboom, niet short)
  - markt: omlaag; strategie: kas; score 0 (drempel 60)
- stand volgens het brein: probleem -- meerdere apparaten en rollen rapeen telefoonteren problemen met JARVIS (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): Claude Code is al uren stil terwijl de werklijst nog open een telefoonsen heeft: pak de volgende een telefoon van de werklijst.; controle is weg en geen opvolger is bereikbaar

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
- controle-1 linie-austerlitz: geen uitslag binnen de tijd (het spel laadde niet, of meldde niet terug) (gemeten 19-12 11:38)
- controle-1 linie-bunkerhill: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail 32 px, scherpte 1.5: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail 32 px, scherpte 1.5 (gemeten 19-12 11:38)
- controle-1 oorlog-friesland: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail auto, stijl echt: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail auto, stijl echt (gemeten 19-12 11:39)

## YouTube
- vandaag (2026-12-22): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 2 vrijgegeven en wachtend

## Overname en niveau van slimheid
- niveau: vol (Vol model: een opvolger neemt het brein waar, met hetzelfde model.) -- gemeten 22-12 02:16
- rektelefoons bereikbaar: 2 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- brein wordt waargenomen door een opvolger, sinds 22-12 02:02
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op S75 (context 4096; 3494 MB vrij bij het starten).
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De controle draait op <toestel> (vanzelf herstart).; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
- 22-12 02:02:22 | brein was 279 s weg; de opvolger S75 neemt het over (met het model dat daar klaar staat).
- 22-12 02:13:12 | opvolger voor controle overgeslagen: die telefoon antwoordt nu niet op adb
- 22-12 02:13:13 | controle is 288 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- een les, de snelheidsmeting
- laatste regel in het logboek: 02:17:33 Modelproef: de meting van het huidige brein gaf niets (0 tok/s); de modelproef wacht tot meten weer werkt.