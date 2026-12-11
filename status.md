# Stand van het rek

Gemaakt 11-12-2026 17:32 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- JARVIS: de rol draait in JARVIS zelf (blijvend, over Tailscale)
- verdeler: nee
- bibliothecaris: nee
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit); <adres> online, 5555 geweigerd (adb draadloos uit); <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- telefoon 2: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- telefoon 3: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- telefoon 4: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 121; klaar op deze computer: code 121
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (11-12 16:22): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 121: 3 telefoons

## Verdeler: geheugen
- 1449 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 09-12 22:22)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 11-12 05:43: 6 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 48.9 s, bron brein, kennis op betekenis, 4.3 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 11-12 02:28 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (RemoteDisconnected)
- 11-12 02:54 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 11.5 tok/s (1495 tokens) | schrijven 3.44 tok/s (middelste van 3, spreiding 0.45) | eerste woord 130.1 s, met cache 0.4 s | nieuwe vraag 6.4 s (24 tokens gelezen) | belasting 15.87; klok grote kern
- opwarmen: 11-12 16:22 | 10 tokens gelezen in 1.8 s
- opwarmen: 11-12 17:32 | 1 tokens gelezen in 0.6 s (teruggezet uit het bestand in 0.3 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 17:18:23 Bibliothecaris: de vorige poging voor de reserve lukte niet (zie console-bibreserve-rol.log); ik probeer het opnieuw.

## Laatste regels over de rollen
- 17:20:28 Beheerder: bibliothecaris antwoordt al 5 rondes niet terwijl de telefoon er is; de rol wordt opnieuw opgezet.
- 17:21:06 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 17:21:06 Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- 17:27:33 Brein: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 17:30:34 Brein: de server was weg op de telefoon. Laatste teken van de server 67 min geleden; telefoon aan sinds 66 min; adb op de telefoon gestart 4 min geleden; 4431 MB vrij. Oorzaak volgens de telefoon: de telefoon is zelf opnieuw opgestart.

## Laatste start van het brein
- 11-12 17:31, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 17:32:30 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 11-12 16:56):   16:56:58 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan? |   16:56:58 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar -- De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daa
- herstart controle (log van 11-12 17:09):   17:09:02   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   17:09:02 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart verdeler (log van 11-12 17:21):   17:21:06   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   17:21:06 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart bibliothecaris (log van 11-12 17:21):   17:21:05   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   17:21:06 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart reserve-bibliothecaris (log van 11-12 17:19):   17:19:00   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   17:19:00 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 70% beantwoord, 35% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 11-12 16:44 brein geen-antwoord, regel ja; 11-12 16:56 brein geen-antwoord, regel ja; 11-12 17:08 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 13 keer, 53% beantwoord, 53% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 30% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 6 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 95% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 09-12 20:21 brein trend-voorzichtig, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 50.3, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 100% beantwoord, 90% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- het leerlab: wisselt de trading bot van instelling: laatste 11 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 11 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 9 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de bibliotheek keuren (reclame, bouwdetails, toerist): nog niet gemeten
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (0 wachten op de keurmeester, 11 goedgekeurd, waarvan 0 door de keurmeester, 0 afgewezen door de keurmeester), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 7 wachten, 18 nagekeken (52 vragen, 36 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - 3 daarvan wachten nog op een proefversie van het rek (de verdeler of de controle schrijft, het brein keurt)
  - proefversie, laatste poging (11-12 17:20): geen pratende rol gezond (de verdeler en de controle antwoorden niet)
  - vraag 1: 18 keer gevraagd, 14 keer eens; de vaste regel zei 17 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 4 keer gevraagd, 4 keer eens
  - vraag 5: 17 keer gevraagd, 10 keer eens; de vaste regel zei 1 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 3 keer gevraagd, 3 keer eens
  - vraag 8: 17 keer gevraagd, 12 keer eens; de vaste regel zei 17 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 3 keer gevraagd, 3 keer eens

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 11-12 17:32
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 22,1% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 36,7% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 50.3, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- stand volgens het brein: probleem -- de vier rollen: antwoordt niet: controle (probleem) (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/15/5; laatste twee jaar -19.4% per jaar, val -39.8% tegen -2.5% per jaar, val -10.7%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 10/1.0, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -2.6% per jaar, val -3.2% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 3.1% per jaar, val -7.1%, vast blijven 2.0% per jaar, val -5.5%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -0.8% per jaar, val -23.0%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 3 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Overname en niveau van slimheid
- niveau: regels (Alleen vaste regels en het geheugen: geen model antwoordt nu.) -- gemeten 11-12 17:31
- rektelefoons bereikbaar: 1 van 4; rollen die antwoorden: 1 van 3 (brein, controle, verdeler)
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).; poort: antwoord zonder ok (http 503)
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: fout: De server kwam niet op (zie Log).; poort: geen antwoord op de eigen poort binnen 8 s (vastgelopen of traag)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 11-12 16:44:25 | verdeler is 368 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 11-12 16:47:28 | brein is 554 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 11-12 16:56:22 | controle is 360 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 17:30:34 Brein: de server was weg op de telefoon. Laatste teken van de server 67 min geleden; telefoon aan sinds 66 min; adb op de telefoon gestart 4 min geleden; 4431 MB vrij. Oorzaak volgens de telefoon: de telefoon is zelf opnieuw opgestart.