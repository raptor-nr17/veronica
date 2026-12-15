# Stand van het rek

Gemaakt 15-12-2026 01:07 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: de rol in JARVIS kwam kort geleden niet op gang (over hoogstens 6 uur opnieuw)
- verdeler: nee
- bibliothecaris: nee
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit); <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline; <adres> offline
- telefoon 2: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- telefoon 3: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- telefoon 4: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- telefoon 5: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (14-12 22:19): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 2 telefoons

## Verdeler: geheugen
- 1449 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 09-12 22:22)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 14-12 19:12: 3 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris NEE
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding, geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✗ **veronica**: Veronica opende niet van een rektelefoon (geen verbinding, geen verbinding, geen verbinding, geen verbinding; 404 = JARVIS ouder dan 1.9.115)
  - ✓ **gewone vraag**: HTTP 200 in 52.0 s, bron brein, kennis op woorden, 3.78 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.

## Eerste woord (vaste meting, nieuwste)
- 14-12 19:53 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (RemoteDisconnected)
- 14-12 20:30 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (TimeoutError)
- opwarmen: 14-12 20:14 | 10 tokens gelezen in 1.2 s
- opwarmen: 14-12 20:19 | 1 tokens gelezen in 0.2 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 20:42:49 Brein: de server was weg op de telefoon. Laatste teken van de server 3 min geleden; telefoon aan sinds 4579 min; adb op de telefoon gestart 189 min geleden; 5347 MB vrij. Oorzaak volgens de telefoon: van buiten gestopt, zonder foutregel in het logboek (de telefoon zelf of een herstelstap).

## Laatste regels over de rollen
- 00:43:36 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 00:43:37 Brein: brein-telefoon niet bereikbaar -- De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- 00:55:13 Beheerder (vaste regel, het brein antwoordde niet op tijd): rek-herstel.
- 00:56:35 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 01:07:12 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd: beheer.

## Laatste start van het brein
- 14-12 19:12, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 01:07:09     - a54-van-anita (<adres>) reageert niet op adb 5555 -- adb-over-tcp staat waarschijnlijk uit (na een herstart). Zet 'm weer aan: sluit die telefoon één keer met de kabel aan en druk op 'Telefoon klaarzetten' (dat zet 5555 herst
- herstart brein (log van 15-12 00:43):   00:43:37 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan? |   00:43:37 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar -- De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daa
- herstart controle (log van 15-12 00:43):   00:43:16   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   00:43:16 adb ziet nu: <adres>=offline <adres>=offline . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart verdeler (log van 15-12 00:43):   00:43:16   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   00:43:16 adb ziet nu: <adres>=offline <adres>=offline . | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart bibliothecaris (log van 15-12 00:43):   00:43:36   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   00:43:36 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart reserve-bibliothecaris (log van 11-12 17:57):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 15% beantwoord, 15% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 23:31 brein geen-antwoord, regel ja; 14-12 23:55 brein geen-antwoord, regel ja; 15-12 00:08 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 15% beantwoord, 15% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 30% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 6 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 60% beantwoord, 60% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 17:57 brein geen-antwoord, regel niets; 14-12 19:59 brein geen-antwoord, regel niets; 14-12 22:19 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 47.5, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 90% beantwoord, 80% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 55% beantwoord, 50% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 21:31 brein geen-antwoord, regel nee; 14-12 22:43 brein geen-antwoord, regel nee; 14-12 23:43 brein geen-antwoord, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 65% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 20:55 brein geen-antwoord, regel nee; 14-12 23:19 brein geen-antwoord, regel nee; 15-12 00:43 brein geen-antwoord, regel nee
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 13 keer 76% beantwoord, 76% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 02:36 brein geen-antwoord, regel nee; 14-12 18:59 brein geen-antwoord, regel nee; 14-12 21:19 brein geen-antwoord, regel nee
- de bibliotheek keuren (reclame, bouwdetails, toerist): nog niet gemeten
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (0 wachten op de keurmeester, 11 goedgekeurd, waarvan 0 door de keurmeester, 0 afgewezen door de keurmeester), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 7 wachten, 18 nagekeken (54 vragen, 36 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - vraag 1: 18 keer gevraagd, 14 keer eens; de vaste regel zei 17 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 4 keer gevraagd, 4 keer eens
  - vraag 5: 18 keer gevraagd, 10 keer eens; de vaste regel zei 1 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 4 keer gevraagd, 3 keer eens
  - vraag 8: 18 keer gevraagd, 12 keer eens; de vaste regel zei 18 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 4 keer gevraagd, 3 keer eens

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 14-12 22:19
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 18,3% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 34,9% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 47.5, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- let op: deze stand is 2 uur oud; de telefoon met de bots meldt niets (op slot na een herstart, of JARVIS uit). Na twee uur zet ARTEMIS de bots op een andere rektelefoon.
- neerzetten (13-12 22:19): de bots staan op een rektelefoon (neergezet)
- stand volgens het brein: probleem -- de vier rollen: antwoordt niet: controle (probleem) (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected
- wacht op het besluit van het brein (porren): brein is weg en geen opvolger is bereikbaar; verdeler is weg en geen opvolger is bereikbaar; controle is weg en geen opvolger is bereikbaar

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/20/5; laatste twee jaar -19.4% per jaar, val -39.8% tegen -3.4% per jaar, val -14.0%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 10/1.0, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -2.6% per jaar, val -3.2% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 3.8% per jaar, val -7.1%, vast blijven 2.2% per jaar, val -5.5%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -0.9% per jaar, val -23.1%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 6 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Overname en niveau van slimheid
- niveau: regels (Alleen vaste regels en het geheugen: geen model antwoordt nu.) -- gemeten 15-12 01:04
- rektelefoons bereikbaar: 0 van 4; rollen die antwoorden: 0 van 3 (brein, controle, verdeler)
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: fout: De controle lag stil en kwam bij het herstarten niet op (zie Log).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 15-12 00:46:15 | brein is 14052 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 15-12 00:46:15 | verdeler is 14053 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 15-12 01:04:17 | controle is 15135 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 01:07:12 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd: beheer.