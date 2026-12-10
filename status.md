# Stand van het rek

Gemaakt 10-12-2026 20:42 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> offline
- telefoon 2: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 121; klaar op deze computer: code 121
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (10-12 19:59): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 121: 4 telefoons

## Verdeler: geheugen
- 1449 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 09-12 22:22)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 10-12 20:36: 5 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 58.3 s, bron brein, kennis op betekenis, 4.37 tok/s: De controle-telefoon controleert de antwoorden van het brein met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 10-12 14:20 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 11.8 tok/s (1495 tokens) | schrijven 2.84 tok/s (middelste van 3, spreiding 0.50) | eerste woord 126.4 s, met cache 0.6 s | nieuwe vraag 5.0 s (24 tokens gelezen) | belasting 12.10; klok grote kern
- 10-12 20:25 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 8.0 tok/s (1495 tokens) | schrijven 3.77 tok/s (middelste van 3, spreiding 0.42) | eerste woord 188.0 s, met cache 0.3 s | nieuwe vraag 4.0 s (24 tokens gelezen) | belasting 13.59; klok grote kern 
- opwarmen: 10-12 20:35 | 10 tokens gelezen in 0.9 s
- opwarmen: 10-12 20:40 | 10 tokens gelezen in 1.0 s (teruggezet uit het bestand in 1.1 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 20:38:00 Brein: de server was weg op de telefoon. Laatste teken van de server 1 min geleden; telefoon aan sinds 7379 min; adb op de telefoon gestart 994 min geleden; 5069 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fo

## Laatste regels over de rollen
- 18:14:16 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd: beheer.
- 20:11:52 Verdeler: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 20:20:13 Beheerder (vaste regel, het brein antwoordde niet op tijd): fysiek.
- 20:20:14 Beheerder (lokale AI): 1 telefoon(s) aan de eigenaar gemeld om fysiek te bekijken.
- 20:38:00 Brein: de server was weg op de telefoon. Laatste teken van de server 1 min geleden; telefoon aan sinds 7379 min; adb op de telefoon gestart 994 min geleden; 5069 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fo

## Laatste start van het brein
- 10-12 20:38, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 14:55:52   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- herstart brein (log van 10-12 04:02):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 10-12 04:20):   gekozen: ggml-org/gemma-3-4b-it-GGUF (gemma-3-4b-it-Q4_K_M.gguf, 2489 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod | Controle: dat is de brein-telefoon zelf. Kies een andere telefoon (de controle moet een tweede, ander model zijn).
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.
- herstart bibliothecaris (log van 05-12 14:35): Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Bibliothecaris: de bibliothecaris-telefoon krijgt een klein embeddingmodel (zoeken op betekenis in de kennisbank); hij wordt NIET schoongeve | Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart reserve-bibliothecaris (log van 09-12 20:58):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 90% beantwoord, 35% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 09-12 00:25 brein nee, regel ja; 10-12 08:12 brein geen-antwoord, regel ja; 10-12 20:22 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 9 keer, 77% beantwoord, 77% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 30% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 6 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 95% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
  - laatste verschillen: 09-12 20:21 brein trend-voorzichtig, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 52.1, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 100% beantwoord, 80% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 7 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 7 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 6 keer 100% beantwoord, 100% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de bibliotheek keuren (reclame, bouwdetails, toerist): nog niet gemeten
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (0 wachten op de keurmeester, 11 goedgekeurd, waarvan 0 door de keurmeester, 0 afgewezen door de keurmeester), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 8 wachten, 17 nagekeken (49 vragen, 33 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - 7 daarvan wachten nog op een proefversie van het rek (de verdeler of de controle schrijft, het brein keurt)
  - proefversie, laatste poging (10-12 20:35): niet aan de beurt, te weinig tijd over in de nakijkronde (de schrijver krijgt 200 s)
  - vraag 1: 17 keer gevraagd, 13 keer eens; de vaste regel zei 16 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 3 keer gevraagd, 3 keer eens
  - vraag 5: 16 keer gevraagd, 9 keer eens; de vaste regel zei 1 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 2 keer gevraagd, 2 keer eens
  - vraag 8: 16 keer gevraagd, 11 keer eens; de vaste regel zei 16 keer ja
    - sinds 9 december (met het aantal punten dat NIET in orde is): 2 keer gevraagd, 2 keer eens

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 10-12 20:39
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 22,4% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 32,2% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 52.1, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de trend is onduidelijk: wachten
  - markt: onduidelijk; strategie: wachten; score 0 (drempel 60)
- stand volgens het brein: probleem -- de vier rollen: antwoordt niet: controle (probleem) (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/15/5; laatste twee jaar -18.9% per jaar, val -39.8% tegen -2.1% per jaar, val -10.7%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 10/1.0, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -2.6% per jaar, val -3.2% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 3.1% per jaar, val -7.1%, vast blijven 2.1% per jaar, val -5.5%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -0.8% per jaar, val -23.0%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 2 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Overname en niveau van slimheid
- niveau: vol (Vol model: een opvolger neemt het brein waar, met hetzelfde model.) -- gemeten 10-12 20:40
- rektelefoons bereikbaar: 3 van 4; rollen die antwoorden: 2 van 3 (brein, controle, verdeler)
- brein wordt waargenomen door een opvolger, sinds 10-12 04:01
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: fout: De server kwam niet op (zie Log).; poort: de doorsturing staat, maar op de telefoon luistert niets (het model draait niet)
- 10-12 16:22:34 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 10-12 16:22:44 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).
- 10-12 16:22:55 | het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 20:38:00 Brein: de server was weg op de telefoon. Laatste teken van de server 1 min geleden; telefoon aan sinds 7379 min; adb op de telefoon gestart 994 min geleden; 5069 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfeen telefoonigheidsproef (stap 3: kijken of de herstart werkt), 