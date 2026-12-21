# Stand van het rek

Gemaakt 21-12-2026 10:12 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- controle: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- verdeler: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> offline; <adres> offline; <adres> offline
- telefoon 2: de telefoon zwijgt helemaal (geen hartslag op zijn laatste adres, geen antwoord): accu leeg, uit, of geen wifi
- telefoon 3: geen eigen adres bekend; op Tailscale: <adres> offline; <adres> offline; <adres> offline
- telefoon 4: geen eigen adres bekend; op Tailscale: <adres> offline; <adres> offline
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Opslag van deze computer
- kaartje gedeeld met Linux: 477 GB, 444 GB vrij (nagekeken 21-12 10:12)
- 20-12 21:28: modellen terug op het kaartje: 1 opgehaald, 0 nog niet (volgende poging over een half uur), 0 zonder bekende bron, 0 wachten op ruimte

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (21-12 09:00): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 4 telefoons

## Verdeler: geheugen
- 5309 MB vrij na het vrijmaken, 779 MB nodig bij de volle context (bij de laatste start, 20-12 12:43)
- 06:57:41 Verdeler: te weinig geheugen voor Qwen3.5-0.8B-Q4_0.gguf (648 MB vrij na het vrijmaken, 707 MB nodig); de rol kiest zelf een kleiner model.

## Leesproef
- 08:23:37 Leesproef: alle kernen scheelt te weinig of schrijft trager (lezen 16.3 tegen 24.9, schrijven 5.81 tegen 5.64 tok/s); niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 21-12 09:12: 3 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris NEE
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 258.5 s, bron brein, kennis op ?, 4.21 tok/s: De controle-telefoon draait het model Gemma-3-4B-IT-Q4_K_M.

## Eerste woord (vaste meting, nieuwste)
- 21-12 09:55 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 26.3 tok/s (47 tokens) | schrijven 5.78 tok/s (middelste van 3, spreiding 0.13) | eerste woord 1.8 s, met cache 0.2 s | nieuwe vraag 1.1 s (24 tokens gelezen) | belasting 16.77; klok grote kern 1.0
- 21-12 09:56 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 -md Qwen3-0.6B-Q4_0.gguf | lezen 24.3 tok/s (47 tokens) | schrijven 5.47 tok/s (middelste van 3, spreiding 0.55) | eerste woord 1.9 s, met cache 0.2 s | nieuwe vraag 1.1 s (24 tokens gelezen) | belasting 1
- opwarmen: 21-12 09:57 | 66 tokens gelezen in 3.5 s
- opwarmen: 21-12 10:09 | 0 tokens gelezen in 0.0 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 10:12:38 Brein: de server was weg op de telefoon. Laatste teken van de server 3 min geleden; telefoon aan sinds 14028 min; adb op de telefoon gestart 3 min geleden; 4170 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fou

## Laatste regels over de rollen
- 09:48:52 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 09:57:55 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (2 keer sinds de vorige melding).
- 10:10:02 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (2 keer sinds de vorige melding).
- 10:11:48 Beheerder (het brein) koos rek-herstel, de vaste regel zegt rol-herstart; niets gedaan.
- 10:12:38 Brein: de server was weg op de telefoon. Laatste teken van de server 3 min geleden; telefoon aan sinds 14028 min; adb op de telefoon gestart 3 min geleden; 4170 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fou

## Laatste start van het brein
- 21-12 09:55, klaar: Modelproef: Qwen3-4B-Q4_K_M.gguf
- laatste stap bij het zoeken van de telefoon: 09:27:10 Bereikt: een telefoon (serie <toestel>) via <toestel>, route kabel. Nu het brein starten.
- herstart brein (log van 21-12 09:28):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart controle (log van 21-12 09:58):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (wifi)). Typ nu in Veronica.
- herstart verdeler (log van 21-12 09:49):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart bibliothecaris (log van 21-12 06:02):   06:02:33   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   06:02:33 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart reserve-bibliothecaris (log van 21-12 09:30):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (wifi)). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 25% beantwoord, 25% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 21-12 05:29 brein geen-antwoord, regel ja; 21-12 06:34 brein geen-antwoord, regel ja; 21-12 06:56 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 25% beantwoord, 25% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 50% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 10 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 50% beantwoord, 50% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 20-12 22:57 brein geen-antwoord, regel niets; 21-12 01:08 brein geen-antwoord, regel niets; 21-12 06:02 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 41.8, een range vraagt onder 20)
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
- 21-12 10:11: 0 van 0 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- wacht: de bibliotheek-telefoon is niet bereikbaar
- kaartje van de Chromebook (20 uur geleden gemeten): 0 MB vrij; 22 bestanden van ARTEMIS op te ruimen (23326 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 21-12 10:00
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 13,4% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 34,4% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 41.8, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt daalt: in kas (spot, geen hefboom, niet short)
  - markt: omlaag; strategie: kas; score 0 (drempel 60)
- stand volgens het brein: probleem -- meerdere rollen antwoorden niet en er zijn meerdere problemen met de telefoon en rollen. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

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
- controle-1 linie-austerlitz: geen uitslag binnen de tijd (het spel laadde niet, of meldde niet terug) (gemeten 19-12 11:38)
- controle-1 linie-bunkerhill: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail 32 px, scherpte 1.5: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail 32 px, scherpte 1.5 (gemeten 19-12 11:38)
- controle-1 oorlog-friesland: chip ANGLE (Imagination Technologies, PowerVR B-Series BXM-8-256,; detail auto, stijl echt: 60 beelden/s (traagste 10% 16.7 ms); vloeiend op detail auto, stijl echt (gemeten 19-12 11:39)

## YouTube
- vandaag (2026-12-21): 0 video ingepland voor het tijdstip uit de lijst, 0 mislukt, 0 onzeker; nog 0 vrijgegeven en wachtend

## Overname en niveau van slimheid
- niveau: klein (Klein model: het brein is weg; de controle of de verdeler valt in.) -- gemeten 21-12 10:11
- rektelefoons bereikbaar: 2 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: Modelproef: Qwen3-4B-Q4_K_M.gguf; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
- verdeler wordt waargenomen door een opvolger, sinds 21-12 09:48
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: De verdeler draait op <toestel> (context 4096; 2364 MB vrij bij het starten).
- 21-12 09:48:28 | controle was 298 s weg; de opvolger  neemt het over (met het model dat daar klaar staat), naast zijn eigen rol.
- 21-12 09:48:29 | verdeler was 300 s weg; de opvolger <toestel> neemt het over (met het model dat daar klaar staat), naast zijn eigen rol.
- 21-12 09:56:53 | de eigen telefoon van controle is weer bereikbaar; de rol gaat terug (poging 1), en de opvolger krijgt zijn eigen rol weer.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- een proef of modelwissel, de zelfstandigheidsproef
- laatste regel in het logboek: 10:12:38 Brein: de server was weg op de telefoon. Laatste teken van de server 3 min geleden; telefoon aan sinds 14028 min; adb op de telefoon gestart 3 min geleden; 4170 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfeen telefoonigheidsproef (stap 3: kijken of de herstart werkt), g