# Stand van het rek

Gemaakt 01-12-2026 10:34 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee
- controle: ja
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen adres van deze telefoon bekend, en op Tailscale staat geen andere telefoon die niet al verbonden is
- telefoon 2: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit)
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## JARVIS op de rektelefoons
- vrijgegeven: code 114; klaar op deze computer: code 112
- bronnen voor een nieuwe JARVIS: serverlink ja, pakket-link ja, release-leestoken nee
- gezien (laatste dag): code 112: 3 telefoons

## Verdeler: geheugen
- 1394 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 15:23)

## Leesproef
- 02:49:25 Leesproef: met alle kernen kwam er geen meting; niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 01-12 02:13: 6 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 105.0 s, bron brein, kennis op betekenis, 3.62 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 30-11 15:51 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 18.1 tok/s (1495 tokens) | schrijven 4.74 tok/s (middelste van 3, spreiding 0.05) | eerste woord 82.4 s, met cache 0.2 s | nieuwe vraag 86.0 s (1493 tokens gelezen) | belasting 14.94; klok grote ke
- 30-11 22:06 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 18.1 tok/s (1495 tokens) | schrijven 4.74 tok/s (middelste van 3, spreiding 0.04) | eerste woord 82.5 s, met cache 0.2 s | nieuwe vraag 86.6 s (1493 tokens gelezen) | belasting 16.35; klok grote ke
- opwarmen: 01-12 01:44 | 1 tokens gelezen in 0.2 s
- opwarmen: 01-12 01:56 | 0 tokens gelezen in 0.0 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 02:42:24 Het brein besloot Claude (nog) niet te porren: JARVIS antwoorden op meerdere apparaten wijzen op een algemeen probleem, geen specifieke code-fout..

## Laatste regels over de rollen
- 09:37:56 Beheerder (het brein) koos rol-herstart, de vaste regel zegt fysiek; niets gedaan.
- 09:50:11 Beheerder (het brein) koos rol-herstart, de vaste regel zegt fysiek; niets gedaan.
- 10:01:22 Beheerder (het brein) koos rol-herstart, de vaste regel zegt fysiek; niets gedaan.
- 10:13:54 Beheerder (het brein) koos rol-herstart, de vaste regel zegt fysiek; niets gedaan.
- 10:26:14 Beheerder (het brein) koos rol-herstart, de vaste regel zegt fysiek; niets gedaan.

## Laatste start van het brein
- 01-12 00:24, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 10:33:07 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan?
- herstart brein (log van 01-12 06:03):   06:03:57 De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daar aan? |   06:03:57 adb ziet nu: <adres>=device <adres>=device <adres>=device <adres>=device <adres>=device <adres>=device . | Brein: brein-telefoon niet bereikbaar -- De relay heeft geen verse hartslag van de telefoon met de rol brein (<toestel>) -- staat JARVIS daa
- herstart controle (log van 30-11 03:26):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server:  |   deze JARVIS heeft geen llama-server (libllamaserver.so); werk JARVIS bij.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 20 keer 100% beantwoord, 15% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de volgende klus kiezen: laatste 14 keer 71% beantwoord, 35% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de stand nakijken: laatste 20 keer 100% beantwoord, 60% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de papierhandel bijstellen: nog niet gemeten
- de range-grid kiezen: nog niet gemeten
- verhalen van de audioreisgids keuren (vragen 1, 5 en 8): nog niet gemeten
- stand volgens het brein: probleem -- Meerdere telefoons en meldkanaal zijn weggevallen. (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos 6 -- Klus 6 (Daarna de rest van de te-doe-lijst) kan pas uitgevoerd worden nadat een telefoon 5 (De overname-proef op het rek) is afgerond.
- wacht op het besluit van het brein (porren): brein is weg en geen opvolger is bereikbaar

## Overname en niveau van slimheid
- niveau: regels (Alleen vaste regels en het geheugen: geen model antwoordt nu.) -- gemeten 01-12 10:31
- brein antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: klaar: Het brein draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De controle draait op <toestel> (context 4096; 4744 MB vrij bij het starten).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 01-12 09:37:21 | opvolger voor brein overgeslagen: de JARVIS op die telefoon heeft geen llama-server (te oud)
- 01-12 09:37:22 | opvolger voor brein overgeslagen: de JARVIS op die telefoon heeft geen llama-server (te oud)
- 01-12 09:37:22 | brein is 26462 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.

## Overname-proef (nagebootste storing)
Overname-proef 30-11 18:05 (wachttijd voor een overname 60 s; gewoon is het 240 s)
- 1 telefoon weg: de eerste opvolger antwoordt na 0 s.
- terug: het brein draait weer op zijn eigen telefoon na 0 s.
- niveau nu: vol

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 10:26:50 Nieuwe versie vanzelf geladen; venv nagelopen, ARTEMIS start binnen een minuut weer als hij aan stond.