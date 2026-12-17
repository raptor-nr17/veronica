# Stand van het rek

Gemaakt 17-12-2026 20:56 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: de rol in JARVIS kwam kort geleden niet op gang (over hoogstens 6 uur opnieuw)
- verdeler: nee
- bibliothecaris: nee
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- telefoon 2: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit); <adres> online, 5555 geweigerd (adb draadloos uit); <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- telefoon 3: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- telefoon 4: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- telefoon 5: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (17-12 16:55): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 2 telefoons

## Verdeler: geheugen
- 1449 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 09-12 22:22)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 17-12 00:22: 2 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris NEE
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding, geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✗ **veronica**: Veronica opende niet van een rektelefoon (geen verbinding, geen verbinding, geen verbinding, geen verbinding; 404 = JARVIS ouder dan 1.9.115)
  - ✗ **gewone vraag**: HTTP 503 in 192.8 s, bron brein, kennis op ?, None tok/s: Het brein antwoordt niet, en de controle en de verdeler ook niet. ARTEMIS probeert het brein vanzelf opnieuw te starten.

## Eerste woord (vaste meting, nieuwste)
- 17-12 00:49 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 -md Qwen3-0.6B-Q4_0.gguf | lezen 12.8 tok/s (33 tokens) | schrijven 6.72 tok/s (middelste van 3, spreiding 0.99) | eerste woord 2.6 s, met cache 0.3 s | nieuwe vraag 1.6 s (24 tokens gelezen) | belasting 1
- 17-12 01:05 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (RemoteDisconnected)
- opwarmen: 17-12 01:06 | 10 tokens gelezen in 0.8 s
- opwarmen: 17-12 01:13 | 1 tokens gelezen in 0.3 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 01:33:11 Brein: de server was weg op de telefoon. Laatste teken van de server 9 min geleden; telefoon aan sinds 7749 min; adb op de telefoon gestart 45 min geleden; 2873 MB vrij. Oorzaak volgens de telefoon: van buiten gestopt, zonder foutregel in het logboek (de telefoon zelf of een herstelstap).

## Laatste regels over de rollen
- 20:03:54 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 20:16:02 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 20:28:15 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 20:40:19 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 20:52:23 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).

## Laatste start van het brein
- 17-12 00:48, klaar: Modelproef: Qwen3-4B-Q4_K_M.gguf
- laatste stap bij het zoeken van de telefoon: 20:56:46 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 17-12 17:32):   17:32:15 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan? |   17:32:15 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar -- De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daa
- herstart controle (log van 17-12 03:05):   03:05:48   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   03:05:48 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart verdeler (log van 17-12 03:17):   03:17:49   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   03:17:49 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart bibliothecaris (log van 17-12 03:17):   03:17:49   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   03:17:49 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart reserve-bibliothecaris (log van 11-12 17:57):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 0% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:50 brein geen-antwoord, regel ja; 17-12 20:02 brein geen-antwoord, regel ja; 17-12 20:50 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 0% beantwoord, 0% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 30% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 6 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 20% beantwoord, 20% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 16:12 brein geen-antwoord, regel niets; 17-12 18:13 brein geen-antwoord, regel niets; 17-12 20:14 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 50, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 5% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 18:38 brein geen-antwoord, regel nee; 17-12 19:38 brein geen-antwoord, regel nee; 17-12 20:38 brein geen-antwoord, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 10% beantwoord, 10% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 17:13 brein geen-antwoord, regel nee; 17-12 18:25 brein geen-antwoord, regel nee; 17-12 19:26 brein geen-antwoord, regel nee
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 25% beantwoord, 20% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 14:21 brein geen-antwoord, regel nee; 17-12 15:24 brein geen-antwoord, regel nee; 17-12 17:25 brein geen-antwoord, regel nee
- de bibliotheek keuren (reclame, bouwdetails, toerist): nog niet gemeten
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (0 wachten op de keurmeester, 11 goedgekeurd, waarvan 0 door de keurmeester, 0 afgewezen door de keurmeester), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 2 wachten, 23 nagekeken (69 vragen, 41 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - vraag 1: 23 keer gevraagd, 15 keer eens; de vaste regel zei 21 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 9 keer gevraagd, 5 keer eens
  - vraag 5: 23 keer gevraagd, 13 keer eens; de vaste regel zei 1 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 9 keer gevraagd, 6 keer eens
  - vraag 8: 23 keer gevraagd, 13 keer eens; de vaste regel zei 23 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 9 keer gevraagd, 4 keer eens

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 17-12 20:50
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 17,5% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 38,9% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 50, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt daalt: in kas (spot, geen hefboom, niet short)
  - markt: omlaag; strategie: kas; score 0 (drempel 60)
- stand volgens het brein: probleem -- de vier rollen: antwoordt niet: controle (probleem) (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): controle is weg en geen opvolger is bereikbaar; verdeler is weg en geen opvolger is bereikbaar

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/15/5; laatste twee jaar -19.7% per jaar, val -39.8% tegen -2.7% per jaar, val -10.7%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 10/1.0, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -2.6% per jaar, val -3.2% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 4.7% per jaar, val -4.0%, vast blijven 2.2% per jaar, val -5.5%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -3.7% per jaar, val -27.5%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 9 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Spellen op de rektelefoons (Linieslag, Havenoorlog)
- geprobeerd 17-12 17:18: geen rektelefoon aan adb (de meting opent de browser via adb)

## Overname en niveau van slimheid
- niveau: regels (Alleen vaste regels en het geheugen: geen model antwoordt nu.) -- gemeten 17-12 20:54
- rektelefoons bereikbaar: 0 van 4; rollen die antwoorden: 0 van 3 (brein, controle, verdeler)
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: Modelproef: Qwen3-4B-Q4_K_M.gguf; poort: geen doorsturing op deze computer (verbinding geweigerd)
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De controle draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 17-12 20:47:51 | brein is 53274 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 17-12 20:50:54 | controle is 53455 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 17-12 20:50:54 | verdeler is 53456 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 20:52:23 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).