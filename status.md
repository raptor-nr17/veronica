# Stand van het rek

Gemaakt 19-12-2026 09:56 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- controle: nee -- adb: een opvolger neemt de rol tijdelijk waar (nooit blijvend in JARVIS)
- verdeler: nee -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- bibliothecaris: ja -- adb: de bibliothecaris draait bewust via adb (embeddings)
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit); <adres> offline
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 123; klaar op deze computer: code 123
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (19-12 05:22): de server heeft niets nieuwers (304)
- gezien (laatste dag): code 123: 3 telefoons

## Verdeler: geheugen
- 2137 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 18-12 17:36)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 19-12 04:56: 5 van 10 goed (zonder Claude; het internet uit, alleen deze computer en het eigen wifi).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler ja, bibliothecaris ja
  - ✗ **stem**: geen stem over het eigen wifi (geen verbinding, geen verbinding; 401 = andere rij-code)
  - ✓ **veronica**: Veronica opent van een rektelefoon over het eigen wifi (HTTP 401, achter de koppelcode)
  - ✓ **gewone vraag**: HTTP 200 in 27.9 s, bron brein, kennis op ?, 2.9 tok/s: De controle-telefoon draait het model Gemma-3-4B-IT-Q4_K_M.

## Eerste woord (vaste meting, nieuwste)
- 19-12 09:53 | Qwen3-4B-Q4_0.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (URLError)
- 19-12 09:55 | Qwen3-4B-Q4_0.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 33.9 tok/s (33 tokens) | schrijven 6.06 tok/s (middelste van 3, spreiding 0.39) | eerste woord 1.0 s, met cache 0.2 s | nieuwe vraag 1.1 s (24 tokens gelezen) | belasting 17.35; klok grote kern 0.67 
- opwarmen: 19-12 09:51 | 66 tokens gelezen in 2.4 s
- opwarmen: 19-12 09:56 | 63 tokens gelezen in 1.8 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 09:50:15 Brein: de server was weg op de telefoon. Laatste teken van de server 2 min geleden; telefoon aan sinds 11126 min; adb op de telefoon gestart 7 min geleden; 4260 MB vrij. Oorzaak volgens de telefoon: van buiten gestopt, zonder foutregel in het logboek (de telefoon zelf of een herstelstap).

## Laatste regels over de rollen
- 09:49:11 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 09:50:13 Bibliothecaris: de server was weg op de telefoon. Laatste teken van de server 25 min geleden; telefoon aan sinds 11123 min; adb op de telefoon gestart 2 min geleden; 3629 MB vrij. Oorzaak volgens de telefoon: de server brak zelf af (een afbreekregel in zijn logboek).
- 09:50:15 Brein: de server was weg op de telefoon. Laatste teken van de server 2 min geleden; telefoon aan sinds 11126 min; adb op de telefoon gestart 7 min geleden; 4260 MB vrij. Oorzaak volgens de telefoon: van buiten gestopt, zonder foutregel in het logboek (de telefoon zelf of een herstelstap).
- 09:53:39 Brein: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 09:54:33 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).

## Laatste start van het brein
- 19-12 09:53, klaar: Modelproef: Qwen3-4B-Q4_0.gguf
- laatste stap bij het zoeken van de telefoon: 09:47:55 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.
- herstart brein (log van 19-12 09:48):   gekozen: Qwen/Qwen3-4B-GGUF (Qwen3-4B-Q4_K_M.gguf, 2497 MB), context 4096, 4 draden, alleen op de telefoon zelf (<adres>). |   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   de telefoon antwoordt nu niet op adb.
- herstart controle (log van 19-12 09:49):   09:49:10   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   09:49:11 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart verdeler (log van 19-12 09:31):   09:31:56   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   09:31:57 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v
- herstart bibliothecaris (log van 18-12 22:22):   drempel: model + 1024 MB vrij (context 4096), anders model + 640 MB (context 2048), een klein model (onder 1 GB) model + 300 MB (context 1 |   gekozen: ggml-org/embeddinggemma-300M-GGUF (embeddinggemma-300M-Q8_0.gguf, 333 MB), context 4096, 4 draden, alleen op de telefoon zelf (<a |   de telefoon antwoordt nu niet op adb.
- herstart reserve-bibliothecaris (log van 19-12 09:37):   09:37:15   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast). |   09:37:16 adb ziet nu: <toestel>=device <adres>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is v

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 70% beantwoord, 70% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 18-12 22:21 brein geen-antwoord, regel ja; 19-12 08:55 brein geen-antwoord, regel ja; 19-12 09:06 brein geen-antwoord, regel ja
  - sinds de vraag aangepast werd (09-12 03:01): 20 keer, 70% beantwoord, 70% eens
- de volgende klus kiezen: laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 03-12 10:13 brein 6, regel l4; 04-12 02:23 brein 6, regel l4; 09-12 01:50 brein geen-antwoord, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 30% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 05-12 23:05 brein in-orde, regel probleem; 05-12 23:42 brein in-orde, regel probleem; 06-12 13:06 brein geen-antwoord, regel probleem
  - sinds de vraag aangepast werd (08-12 01:16): 6 keer, 100% beantwoord, 100% eens
- de papierhandel bijstellen: laatste 20 keer 20% beantwoord, 20% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: 17-12 22:15 brein geen-antwoord, regel niets; 18-12 13:15 brein geen-antwoord, regel niets; 18-12 22:58 brein geen-antwoord, regel niets
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 47.2, een range vraagt onder 20)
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

## Videobibliotheek
- 19-12 09:56: 0 van 0 bestanden op de SD-kaart van de bibliotheek-telefoon, 0 wachten -- wacht: geen videomap gevonden
- kaartje van de Chromebook (16 uur geleden gemeten): 0 MB vrij; 18 bestanden van ARTEMIS op te ruimen (21425 MB)

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 19-12 09:47
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - BTC staat 12,8% onder zijn gemiddelde van 200 kaarsen van 4 uur; komt hij erboven, dan gaat de bot weer kopen
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
  - BTC staat 36% onder zijn 100-daags gemiddelde; komt hij erboven, dan gaat de bot weer kopen
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 47.2, een range vraagt onder 20)
- wisselbot (strategie per trend): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt daalt: in kas (spot, geen hefboom, niet short)
  - markt: omlaag; strategie: kas; score 0 (drempel 60)
- stand volgens het brein: probleem -- de vier rollen: antwoordt niet: controle (probleem) (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

## Leerlab (papier)
- nu 4H/200/25/2, kandidaat 1D/100/15/5; laatste twee jaar -18.4% per jaar, val -37.9% tegen -2.0% per jaar, val -10.7%
- op ongeziene data: kiezen 7.3% per jaar, val -33.1%, vast blijven 5.1% per jaar, val -37.3%

## Gridlab (papier)
- nu 16/1.2, kandidaat 16/1.2 (lijnen/afstand x ATR, filter sma100); het laatste jaar -0.4% per jaar, val -1.0% tegen -0.4% per jaar, val -1.0%
- op ongeziene data: kiezen 5.4% per jaar, val -4.0%, vast blijven 2.7% per jaar, val -2.0%

## Wissellab (papier)
- nu 60/3, kandidaat 70/4 (drempel/stop x ATR); het laatste jaar -17.1% per jaar, val -17.5% tegen -7.6% per jaar, val -8.7%
- op ongeziene data: kiezen -4.4% per jaar, val -27.3%, vast blijven 0.2% per jaar, val -21.4%

## Leerbot 2 minuten (papier)
- 1000.0 nepgeld, vandaag: kas (vaste regel: kas), 11 dagen gespeeld

## 3D-proef (Vrouwezand)
- controle-1: WebGL2 ja, chip Mali-G76; scherpte 1: 60 beelden/s, traagste 10% 16.8 ms, scherpte 1.5: 60 beelden/s, traagste 10% 16.8 ms, scherpte 2: 60 beelden/s, traagste 10% 16.8 ms
- verdeler-1: WebGL2 ja, chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2); scherpte 1: 61 beelden/s, traagste 10% 16.6 ms, scherpte 1.5: 61 beelden/s, traagste 10% 16.6 ms, scherpte 2: 61 beelden/s, traagste 10% 16.6 ms

## 3D in de wereld zelf (Vrouwezand)
- verdeler-1: chip ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2), begint op midden, kan aan: laag (hapert); laag 30 beelden/s (traagste 10% 66.1 ms), midden 30 beelden/s (traagste 10% 33.1 ms), hoog 30 beelden/s (traagste 10% 49.7 ms)

## 3D-proef (Vrouwezand)
- geprobeerd 10-12 19:16: 1 rektelefoons, nog geen uitslag; opnieuw na zes uur

## Spellen op de rektelefoons (Linieslag, Havenoorlog)
- geprobeerd 19-12 05:34: geen rektelefoon aan adb (de meting opent de browser via adb)

## YouTube
- vandaag (2026-12-19): 0 video ingepland voor het tijdstip uit de lijst, 5 mislukt, 0 onzeker; nog 1 vrijgegeven en wachtend

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 19-12 09:55
- rektelefoons bereikbaar: 2 van 4; rollen die antwoorden: 1 van 3 (brein, controle, verdeler)
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De controle draait op S75 (context 4096; 3547 MB vrij bij het starten).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: De verdeler draait op <toestel> (context 4096; 2292 MB vrij bij het starten).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 19-12 09:25:08 | brein was 294 s weg; de opvolger S75 neemt het over (met het model dat daar klaar staat).
- 19-12 09:25:37 | het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).
- 19-12 09:47:55 | de eigen telefoon van brein is weer bereikbaar; de rol gaat terug (poging 2), en de opvolger krijgt zijn eigen rol weer.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 09:54:33 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 2 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).