# Stand van het rek

Gemaakt 30-11-2026 15:25 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja
- controle: nee
- verdeler: ja
- bibliothecaris: ja
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit)
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Verdeler: geheugen
- 1394 MB vrij na het vrijmaken, 875 MB nodig bij de volle context (bij de laatste start, 30-11 15:23)

## Leesproef
- 02:49:25 Leesproef: met alle kernen kwam er geen meting; niet gekozen.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 30-11 07:25: 4 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler NEE, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 64.0 s, bron brein, kennis op betekenis, 5.23 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 30-11 08:25 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 --load-mode mmap+mlock | lezen 17.6 tok/s (1495 tokens) | schrijven 4.74 tok/s (middelste van 3, spreiding 0.05) | eerste woord 84.7 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 
- 30-11 08:43 | Qwen3-4B-Q4_K_M.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 17.7 tok/s (1495 tokens) | schrijven 4.75 tok/s (middelste van 3, spreiding 0.04) | eerste woord 84.3 s, met cache 0.2 s | nieuwe vraag 2.0 s (24 tokens gelezen) | belasting 17.55; klok grote kern 
- opwarmen: 30-11 08:53 | 1 tokens gelezen in 0.2 s
- opwarmen: 30-11 15:22 | 1 tokens gelezen in 0.2 s (teruggezet uit het bestand in 18.6 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 03:25:20 Overname: de opvolger van controle kwam niet op: fout: Geen llama-server in deze JARVIS.

## Laatste regels over de rollen
- 14:55:34 Beheerder (vaste regel, het brein antwoordde niet op tijd): rol-herstart.
- 14:55:34 Beheerder: brein antwoordt al 37 rondes niet terwijl de telefoon er is; de rol wordt opnieuw opgezet.
- 14:55:34 Beheerder: verdeler antwoordt al 37 rondes niet terwijl de telefoon er is; de rol wordt opnieuw opgezet.
- 15:23:58 Brein: brein-telefoon niet bereikbaar --   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- 15:25:18 Beheerder (het brein) koos geen-antwoord, de vaste regel zegt rol-herstart; niets gedaan.

## Laatste start van het brein
- 30-11 15:20, klaar: Het brein draait op een telefoon (vanzelf herstart).
- laatste stap bij het zoeken van de telefoon: 12:09:04   Rek via Tailscale: 3 telefoon(s) verbonden. Blijft werken na een verhuizing (het 100.x-adres is vast).
- herstart brein (log van 30-11 14:55): Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is. | Brein: deze telefoon neemt nu een hogere rol waar; deze rol wacht tot die terug is.
- herstart controle (log van 30-11 03:26):   gekozen: ggml-org/gemma-3-1b-it-GGUF (gemma-3-1b-it-Q4_K_M.gguf, 806 MB), context 2048, 4 draden, alleen op de telefoon zelf (<adres>). |   llama-server:  |   deze JARVIS heeft geen llama-server (libllamaserver.so); werk JARVIS bij.
- herstart verdeler (log van 30-11 14:55): Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere. | Verdeler: dat is de brein- of de controle-telefoon. Kies een andere.

## Wat het lokale brein zelf doet
- besluiten of Claude gepord wordt: laatste 14 keer 0% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de volgende klus kiezen: laatste 3 keer 0% beantwoord, 0% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de stand nakijken: laatste 7 keer 14% beantwoord, 14% eens met de vaste regel -- nog niet overgedragen, de vaste regel geldt
- de papierhandel bijstellen: nog niet gemeten
- de range-grid kiezen: nog niet gemeten
- stand volgens het brein: geen-antwoord -- URLError (vaste regel: probleem)
- volgende klus uit werk.md: l4 (Per taak meten of het brein het aankan, en overschuiven.); het brein koos geen-antwoord -- RemoteDisconnected

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.) -- gemeten 30-11 15:22
- controle antwoordt niet op de eigen telefoon; telefoon bereikbaar: nee; laatste start: fout: Geen llama-server in deze JARVIS.; poort: geen doorsturing op deze computer (verbinding geweigerd)
- verdeler antwoordt niet op de eigen telefoon; telefoon bereikbaar: ja; laatste start: klaar: De verdeler draait op <toestel> (vanzelf herstart).; poort: geen doorsturing op deze computer (verbinding geweigerd)
- 30-11 15:08:04 | brein is 22319 s weg en geen opvolger is bereikbaar; de invallers en de vaste regels vangen het op.
- 30-11 15:17:31 | een achtergebleven merkteken van de overname-proef opgeruimd (er loopt geen proef).
- 30-11 15:17:35 | de opvolger van controle laat de rol los: hij antwoordt niet, en er is geen andere opvolger. Zijn eigen rol mag weer; voor controle slaan we hem 6 uur over.

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 15:25:18 Beheerder (het brein) koos geen-antwoord, de vaste regel zegt rol-herstart; niets gedaan.