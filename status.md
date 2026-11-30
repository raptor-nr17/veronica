# Stand van het rek

Gemaakt 30-11-2026 19:08 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja
- controle: ja
- verdeler: ja
- bibliothecaris: nee
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Verdeler: geheugen
- 1394 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 15:23)

## Leesproef
- 02:49:25 Leesproef: met alle kernen kwam er geen meting; niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 30-11 16:37: 6 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 64.8 s, bron brein, kennis op betekenis, 5.08 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 30-11 08:43 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.7 tok/s (1495 tokens) | schrijven 4.75 tok/s (middelste van 3, spreiding 0.04) | eerste woord 84.3 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 17.55; klok grote kern 
- 30-11 15:51 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 18.1 tok/s (1495 tokens) | schrijven 4.74 tok/s (middelste van 3, spreiding 0.05) | eerste woord 82.4 s, met cache 0.2 s | nieuwe vraag 86.0 s (1493 tokens gelezen) | belasting 14.94; klok grote ke
- opwarmen: 30-11 18:57 | 397 tokens gelezen in 15.5 s (bewaard in 0.1 s)
- opwarmen: 30-11 19:03 | 1 tokens gelezen in 0.2 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 03:25:20 Overname: de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.

## Laatste regels over de rollen
- 17:52:26 Beheerder (het brein) koos geen-antwoord, de vaste regel zegt rol-herstart; niets gedaan.
- 18:03:59 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 18:04:58 Beheerder (het brein) koos geen-antwoord, de vaste regel zegt rol-herstart; niets gedaan.
- 18:05:34 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd.
- 18:25:41 Brein: een verweesd slot (van een afgebroken proefbank of modelproef) opgeruimd.

## Laatste start van het brein
- 30-11 18:10, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 19:04:17 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 30-11 14:55): Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart controle (log van 30-11 03:26):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server:  |   deze JARVIS heeft geen llama-server (libllamaserver.so); werk JARVIS bij.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 17 keer 11% beantwoord, 11% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de volgende klus kiezen: laatste 6 keer 50% beantwoord, 33% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de stand nakijken: laatste 12 keer 50% beantwoord, 41% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de papierhandel bijstellen: nog niet gemeten
- de range-grid kiezen: nog niet gemeten
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): nog niet gemeten
- stand volgens het brein: in-orde -- Alles werkt normaal, inclusief JARVIS antwoorden en SearXNG draait. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos l4 -- L4 moet als volgende gedaan worden omdat het de eerste opdracht in de gegeven volgorde is en er is geen aanduiding dat een andere opdracht eerst moet worden uit

## Overname en niveau van slimheid
- niveau: klein (Klein model: het brein is weg; de controle of de verdeler valt in.) -- gemeten 30-11 19:03
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 30-11 17:47:01 | opvolger voor controle overgeslagen: de JARVIS op die telefoon heeft geen llama-server (te oud)
- 30-11 17:47:01 | controle is 4081 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 30-11 18:05:36 | proef: - 1 telefoon weg: de eerste opvolger antwoordt na 0 s. - terug: het brein draait weer op zijn eigen telefoon na 0 s. - niveau nu: vol

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 19:07:27 JARVIS op de verdeler-telefoon (<toestel>) meldde zich niet bij de relay; ik heb JARVIS opnieuw geopend.