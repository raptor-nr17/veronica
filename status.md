# Stand van het rek

Gemaakt 15-12-2026 13:30 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: de rol in JARVIS kwam kort geleden niet op gang (over hoogstens 6 uur opnieuw)
- verdeler: nee
- bibliothecaris: nee
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit); <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- telefoon 2: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- telefoon 3: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- telefoon 4: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (15-12 10:27): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 2 telefoons

## Verdeler: geheugen
- 1449 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 09-12 22:22)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 15-12 13:13: 4 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris NEE
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding, geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 24.2 s, bron brein, kennis op woorden, 5.61 tok/s: De controle-telefoon controleert de antwoorden van het brein met een ander taalmodel en zegt of ze kloppen.

## Eerste woord (vaste meting, nieuwste)
- 15-12 13:06 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 -md Qwen3-0.6B-Q4_0.gguf | lezen 20.5 tok/s (33 tokens) | schrijven 6.58 tok/s (middelste van 3, spreiding 0.67) | eerste woord 1.6 s, met cache 0.2 s | nieuwe vraag 1.5 s (24 tokens gelezen) | belasting 1
- 15-12 13:28 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 19.6 tok/s (33 tokens) | schrijven 6.71 tok/s (middelste van 3, spreiding 0.19) | eerste woord 1.7 s, met cache 0.2 s | nieuwe vraag 1.4 s (24 tokens gelezen) | belasting 12.02; klok grote kern 0.5
- opwarmen: 15-12 13:21 | 1 tokens gelezen in 0.2 s
- opwarmen: 15-12 13:27 | 10 tokens gelezen in 0.7 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 13:13:03 Brein: de server was weg op de telefoon. Laatste teken van de server 1 min geleden; telefoon aan sinds 5569 min; adb op de telefoon gestart 12 min geleden; 5423 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fou

## Laatste regels over de rollen
- 13:05:14 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 13:13:03 Brein: de server was weg op de telefoon. Laatste teken van de server 1 min geleden; telefoon aan sinds 5569 min; adb op de telefoon gestart 12 min geleden; 5423 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fou
- 13:18:28 Brein: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (3 keer sinds de vorige melding).
- 13:18:55 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (2 keer sinds de vorige melding).
- 13:25:25 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).

## Laatste start van het brein
- 15-12 13:13, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 06:24:15 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (wifi). Nu het brein starten.
- herstart brein (log van 15-12 06:25):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (wifi)). Typ nu in Veronica.
- herstart controle (log van 15-12 06:21):   06:21:30   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   06:21:30 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart verdeler (log van 15-12 12:44): Verdeler: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Verdeler: <toestel> krijgt een klein, snel model (deelt vragen in en beantwoordt korte); hij wordt NIET schoongeveegd. | Verdeler: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart bibliothecaris (log van 15-12 07:35):   07:35:01   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   07:35:02 adb ziet nu: <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart reserve-bibliothecaris (log van 11-12 17:57):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 20% beantwoord, 20% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 15-12 07:34 brein geen-antwoord, regel ja; 15-12 10:11 brein geen-antwoord, regel ja; 15-12 13:25 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 20% beantwoord, 20% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 30% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 6 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 50% beantwoord, 50% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 22:19 brein geen-antwoord, regel niets; 15-12 03:43 brein geen-antwoord, regel niets; 15-12 05:44 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 47.9, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 90% beantwoord, 80% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 50% beantwoord, 45% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 22:43 brein geen-antwoord, regel nee; 14-12 23:43 brein geen-antwoord, regel nee; 15-12 11:30 brein geen-antwoord, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 65% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 20:55 brein geen-antwoord, regel nee; 14-12 23:19 brein geen-antwoord, regel nee; 15-12 00:43 brein geen-antwoord, regel nee
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 15 keer 73% beantwoord, 73% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 14-12 18:59 brein geen-antwoord, regel nee; 14-12 21:19 brein geen-antwoord, regel nee; 15-12 13:12 brein geen-antwoord, regel nee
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
- stand gemeten: 15-12 13:23
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 20,1% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 37,2% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 47.9, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- stand volgens het brein: probleem -- de vier rollen: antwoordt niet: controle (probleem) (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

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
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 7 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Overname en niveau van slimheid
- niveau: vol (Vol model: een opvolger neemt het brein waar, met hetzelfde model.) -- gemeten 15-12 13:27
- rektelefoons bereikbaar: 1 van 4; rollen die antwoorden: 1 van 3 (brein, controle, verdeler)
- brein wordt waargenomen door een opvolger, sinds 15-12 06:24
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: fout: De controle lag stil en kwam bij het herstarten niet op (zie Log).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 15-12 12:44:50 | verdeler was 724 s weg; de opvolger <toestel> neemt het over (met het model dat daar klaar staat), naast zijn eigen rol.
- 15-12 13:21:07 | de opvolger van verdeler laat de rol los: hij antwoordt niet, en er is geen andere opvolger. Zijn eigen rol mag weer; voor verdeler slaan we hem 6 uur over.
- 15-12 13:24:08 | verdeler is 545 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 13:25:25 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).