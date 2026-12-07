# Stand van het rek

Gemaakt 07-12-2026 20:23 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja -- adb: de rol in JARVIS kwam kort geleden niet op gang (over hoogstens 6 uur opnieuw)
- controle: ja -- adb: de rol in JARVIS kwam hier al 2 keer niet op gang (pas opnieuw met een nieuwere JARVIS)
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee -- adb: de bibliothecaris draait bewust via adb (embeddings)

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 116; klaar op deze computer: code 116
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- laatste poging van de serverlink (06-12 08:59): de server heeft niets nieuwers (304)
- gezien (laatste dag): nog niets nagekeken

## Verdeler: geheugen
- 1375 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 04-12 15:15)

## Leesproef
- nog niet gedaan

## Zelfstandigheidsproef
- Zelfstandigheidsproef 06-12 11:59: 8 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 35.6 s, bron brein, kennis op betekenis, 4.1 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 06-12 07:02 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.1 tok/s (1495 tokens) | schrijven 4.64 tok/s (middelste van 3, spreiding 0.20) | eerste woord 87.3 s, met cache 0.3 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 16.73; klok grote kern 
- 06-12 13:09 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 15.1 tok/s (1495 tokens) | schrijven 4.06 tok/s (middelste van 3, spreiding 0.52) | eerste woord 98.9 s, met cache 0.3 s | nieuwe vraag 2.4 s (24 tokens gelezen) | belasting 17.74; klok grote kern 
- opwarmen: 06-12 13:29 | 10 tokens gelezen in 0.8 s
- opwarmen: 06-12 13:34 | 1 tokens gelezen in 0.2 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 12:00:30 Fout-dagboek: 1 nieuwe vraag/vragen; de dagboekles vanzelf.

## Laatste regels over de rollen
- 11:58:35 Brein: de server was weg op de telefoon. Laatste teken van de server 4 min geleden; telefoon aan sinds 7556 min; adb op de telefoon gestart 10 min geleden; 4834 MB vrij. Oorzaak volgens de telefoon: bewust gestopt door de zelfstandigheidsproef (stap 3: kijken of de herstart werkt), geen fou
- 20:22:53 Brein: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 20:22:55 Controle: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 20:22:57 Verdeler: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).
- 20:22:59 Bibliothecaris: de doorsturing op deze computer was weg; binnen een paar seconden teruggezet (1 keer sinds de vorige melding).

## Laatste start van het brein
- 06-12 11:59, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 20:22:51   Rek via Tailscale: 4 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- herstart brein (log van 04-12 03:37):   de rol in JARVIS kwam hier kort geleden niet op gang; de oude weg (adb). |   llama-server: dotprod |   klaar: het brein antwoordt (route: draadloos (Tailscale)). Typ nu in Veronica.
- herstart controle (log van 05-12 17:48):   de rol in JARVIS kwam hier al 2 keer niet op gang; de oude weg (adb), tot er een nieuwere JARVIS op deze telefoon staat. |   llama-server: dotprod |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.
- herstart bibliothecaris (log van 05-12 14:35): Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Bibliothecaris: de bibliothecaris-telefoon krijgt een klein embeddingmodel (zoeken op betekenis in de kennisbank); hij wordt NIET schoongeve | Bibliothecaris: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart reserve-bibliothecaris (log van 05-12 17:52):   llama-server: dotprod |   model naar de telefoon zetten (333 MB; over Tailscale duurt dat langer)... |   klaar: het brein antwoordt (route: kabel). Typ nu in Veronica.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein nee, regel ja; brein nee, regel ja; brein nee, regel ja
- de volgende klus kiezen: laatste 20 keer 100% beantwoord, 70% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein 6, regel l4; brein 6, regel l4; brein 6, regel l4
- de stand nakijken: laatste 20 keer 95% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
  - laatste verschillen: brein in-orde, regel probleem; brein in-orde, regel probleem; brein geen-antwoord, regel probleem
- de papierhandel bijstellen: laatste 20 keer 100% beantwoord, 100% eens met de vaste regel -- OVERGEDRAGEN, de keuze van het brein geldt
- de range-grid kiezen: nog niet gemeten -- er valt nog niets te kiezen: de markt beweegt niet zijwaarts (ADX 60.1, een range vraagt onder 20)
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): laatste 20 keer 95% beantwoord, 65% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- bibliotheek vullen: 24 onderwerpen gezocht, 20 voorstellen (20 wachten op een mens, 0 goedgekeurd), 4 afgekeurd door de code, 0 niets gevonden, 0 zonder zin van het model
- bibliotheek, zoeken (04-12 19:05): zoeken lukt
- verhalen keuren: 7 wachten, 10 nagekeken (28 vragen, 16 eens met de vaste regel); alleen advies, niets gaat vanzelf live
  - vraag 1: 10 keer gevraagd, 6 keer eens; de vaste regel zei 10 keer ja
  - vraag 5: 9 keer gevraagd, 4 keer eens; de vaste regel zei 1 keer ja
  - vraag 8: 9 keer gevraagd, 6 keer eens; de vaste regel zei 9 keer ja

## Papierhandel (nepgeld, geen echte orders)
- stand gemeten: 06-12 13:28
- trading bot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: BTC staat onder zijn 200-daags gemiddelde, dus alles in kas (de cash-regel uit het onderzoek)
  - belegd: 0% van het nepgeld
- gridbot: aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: het trendfilter is dicht (BTC onder het gemiddelde), de grid wacht in kas
- range-grid (proef): aan, nepgeld 1000 (begon met 1000), val vanaf de top 0%
  - staat stil: de markt beweegt niet zijwaarts, dus de code maakt geen range (ADX 60.1, een range vraagt onder 20)
- let op: deze stand is 30 uur oud; de telefoon met de bots meldt niets (op slot na een herstart, of JARVIS uit). Na twee uur zet ARTEMIS de bots op een andere rektelefoon.
- neerzetten (05-12 14:46): de bots stonden op een rektelefoon die 5 uur niets van de bots meldde (op slot na een herstart, of JARVIS uit); ze staan nu op een andere
- stand volgens het brein: geen-antwoord -- TimeoutError (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos l4 -- De taak meten of het brein het kan aanhouden moet als eerste worden uitgevoerd om te controleren of het brein in staat is om taken te verwerken, wat vereist is

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 06-12 13:34; VEROUDERD: de overname-ronde kwam er niet aan toe
- rektelefoons bereikbaar: 4 van 4; rollen die antwoorden: 3 van 3 (brein, controle, verdeler)
- 06-12 07:41:40 | het model voor controle staat klaar op opvolger 1 (gemma-3-4b-it-Q4_K_M.<toestel>).
- 06-12 07:41:47 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).
- 06-12 10:42:38 | het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 20:23:35 Bewaker: de nakijkronde stond stil; ik heb hem zelf gestart.