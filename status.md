# Stand van het rek

Gemaakt 18-12-2026 01:05 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- controle: nee -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- verdeler: nee -- JARVIS: de rol draait in JARVIS zelf (blijvend, over Tailscale)
- bibliothecaris: nee
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- telefoon 2: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit); <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- telefoon 3: de telefoon is op het net en JARVIS klopt, maar adb draadloos staat uit (meestal na een herstart): een keer de kabel zet het terug
- telefoon 4: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- telefoon 5: poort 5555 staat open, maar adb verbindt niet: op de telefoon "Toestaan" tikken, of een keer de kabel
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (17-12 23:57): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 3 telefoons

## Verdeler: geheugen
- 1449 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 09-12 22:22)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 17-12 23:05: 4 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris NEE
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding, geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 25.5 s, bron brein, kennis op ?, 5.41 tok/s: De controle-telefoon controleert de antwoorden van het brein met het model Llama-3.2-3B-Instruct-Q4_K_M en zegt of ze kl

## Eerste woord (vaste meting, nieuwste)
- 18-12 00:49 | Qwen3-4B-Q4_K_M.gguf, kernen c0 2, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 11.7 tok/s (33 tokens) | schrijven 4.24 tok/s (middelste van 3, spreiding 0.05) | eerste woord 2.8 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 17.24; klok grote kern 0.9
- 18-12 01:04 | Qwen3-4B-Q4_K_M.gguf, kernen c0 2, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 11.7 tok/s (33 tokens) | schrijven 4.24 tok/s (middelste van 3, spreiding 0.05) | eerste woord 2.8 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 17.92; klok grote kern 2.2
- opwarmen: 18-12 00:53 | 60 tokens gelezen in 5.1 s
- opwarmen: 18-12 00:59 | 10 tokens gelezen in 1.1 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 23:04:45 Brein: de server was weg op de telefoon. Laatste teken van de server 3 min geleden; telefoon aan sinds 9040 min; adb op de telefoon gestart 3 min geleden; 4793 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fout

## Laatste regels over de rollen
- 00:52:00 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 00:58:02 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 00:58:51 Beheerder (vaste regel, het brein antwoordde niet op tijd): zoek-telefoons.
- 01:04:09 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 01:05:39 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd: beheer.

## Laatste start van het brein
- 18-12 00:35, klaar: Het brein draait op een telefoon (context 4096; 3795 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 00:34:33 Bereikt: een telefoon (serie <toestel>) via <toestel>, route kabel. Nu het brein starten.
- herstart brein (log van 18-12 00:35):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart controle (log van 18-12 01:01):   gekozen: ggml-org/gemma-3-4b-it-GGUF (gemma-3-4b-it-Q4_K_M.gguf, 2489 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server: dotprod |   de server kwam niet op binnen 4 minuten. Laatste regels van de telefoon: <adres> I srv  server_run_i: model loaded <adres> I srv  server_o
- herstart verdeler (log van 18-12 00:46):   00:46:48   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   00:46:48 adb ziet nu: <toestel>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 1 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart bibliothecaris (log van 17-12 03:17):   03:17:49   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?). |   03:17:49 adb ziet nu: geen enkel toestel. | Brein: brein-telefoon niet bereikbaar --   Geen telefoon via Tailscale verbonden (is Tailscale op de telefoons aan en adb 5555?).
- herstart reserve-bibliothecaris (log van 11-12 17:57):   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 22:03 brein geen-antwoord, regel ja; 17-12 22:52 brein geen-antwoord, regel ja; 17-12 23:29 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 5% beantwoord, 5% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 30% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 6 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 15% beantwoord, 15% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 18:13 brein geen-antwoord, regel niets; 17-12 20:14 brein geen-antwoord, regel niets; 17-12 22:15 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 50, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 45% beantwoord, 40% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- het leerlab: wisselt de trading bot van instelling: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 20:38 brein geen-antwoord, regel nee; 17-12 21:39 brein geen-antwoord, regel nee; 17-12 22:39 brein geen-antwoord, regel nee
- het gridlab: wisselt de gridbot van lijnen of afstand: laatste 20 keer 5% beantwoord, 5% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 19:26 brein geen-antwoord, regel nee; 17-12 21:15 brein geen-antwoord, regel nee; 17-12 22:27 brein geen-antwoord, regel nee
- de wisselbot: ja of nee tegen een kans: nog niet gemeten
- het wissellab: wisselt de wisselbot van drempel of stop: laatste 20 keer 20% beantwoord, 15% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 17:25 brein geen-antwoord, regel nee; 17-12 21:27 brein geen-antwoord, regel nee; 17-12 23:04 brein geen-antwoord, regel nee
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
- stand gemeten: 18-12 01:05
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 18,4% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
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
- wacht op het besluit van het brein (porren): controle is weg en geen opvolger is bereikbaar

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/20/5; laatste twee jaar -19.6% per jaar, val -39.7% tegen -3.5% per jaar, val -14.0%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 4.8% per jaar, val -4.0%, vast blijven 2.4% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -4.6% per jaar, val -27.7%, vast blijven 0.2% per jaar, val -21.4%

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
- geprobeerd 17-12 23:28: geen rektelefoon aan adb (de meting opent de browser via adb)

## Overname en niveau van slimheid
- niveau: vol (Vol model: een opvolger neemt het brein waar, met hetzelfde model.) -- gemeten 18-12 01:04
- rektelefoons bereikbaar: 1 van 4; rollen die antwoorden: 1 van 3 (brein, controle, verdeler)
- brein wordt waargenomen door een opvolger, sinds 18-12 00:34
  - antwoordt nu: ja; eigen telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op S75 (context 4096; 3795 MB vrij bij het starten).
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: fout: De server kwam niet op (zie Log).; poort: geen antwoord op de eigen poort binnen 8 s (vastgelopen of traag)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: laadt: De verdeler is aan JARVIS op <toestel> gegeven; JARVIS haalt en laadt het model zelf (dat kan even duren).; poort: geen antwoord op de eigen poort binnen 8 s (vastgelopen of traag)
- 18-12 00:59:42 | het model voor brein staat klaar op opvolger 2 (Qwen3-4B-Q4_K_M.<toestel>).
- 18-12 00:59:44 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 18-12 00:59:47 | het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- een les, een proef of modelwissel
- laatste regel in het logboek: 01:05:39 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd: beheer.