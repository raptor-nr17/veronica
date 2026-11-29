# Stand van het rek

Gemaakt 29-11-2026 23:03 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: ja
- controle: nee
- verdeler: nee
- bibliothecaris: nee
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> online, 5555 geweigerd (adb draadloos uit)
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Verdeler: geheugen
- nog niet gemeten (wordt gemeten als de waakhond de verdeler start)

## Leesproef
- 13:41:29 Leesproef: de meting van de huidige opstelling kwam niet rond; NIET afgevinkt, de volgende keer opnieuw.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 29-11 22:05: 4 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✗ **rollen**: antwoorden op hun poort: brein ja, controle NEE, verdeler ja, bibliothecaris NEE
  - ✓ **gewone vraag**: HTTP 200 in 42.1 s, bron brein, kennis op woorden, 5.6 tok/s: De controle-telefoon kijkt de antwoorden van het brein na met een ander taalmodel en zegt of ze kloppen.
  - ✗ **controle**: oordeel van de controle-telefoon: kwam niet
  - ✗ **bibliothecaris**: de kennis gekozen op woorden

## Eerste woord (vaste meting, nieuwste)
- 29-11 13:32 | Qwen3-4B-Q4_0.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 19.9 tok/s (1496 tokens) | schrijven 4.60 tok/s (middelste van 3, spreiding 0.16) | eerste woord 75.2 s, met cache 0.3 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 15.71; klok grote kern 1.
- 29-11 13:41 | Qwen3-4B-Q4_0.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (URLError)
- opwarmen: 29-11 22:58 | 398 tokens gelezen in 16.1 s (bewaard in 0.1 s)
- opwarmen: 29-11 23:03 | 1 tokens gelezen in 0.2 s (teruggezet uit het bestand in 0.1 s)

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 22:02:27 Bibliothecaris: de vorige poging voor de reserve lukte niet (zie console-bibreserve-rol.log); ik probeer het opnieuw.

## Laatste start van het brein
- 29-11 22:51, klaar: Het brein draait op een telefoon (context 4096; 4686 MB vrij bij het starten).
- laatste stap bij het zoeken van de telefoon: 22:44:18 Bereikt: een telefoon (serie <toestel>) via <adres>, route draadloos (Tailscale). Nu het brein starten.

## Overname en niveau van slimheid
- niveau: vol (Vol model: het brein draait op zijn eigen telefoon.)
- controle wordt waargenomen door een opvolger, sinds 29-11 21:39
- 29-11 22:22:28 | de eigen telefoon van brein is weer gezond; de rol gaat terug, en de opvolger krijgt zijn eigen rol weer.
- 29-11 22:35:03 | brein was 386 s weg; de opvolger een telefoon neemt het over (met het model dat daar klaar staat).
- 29-11 22:44:16 | de eigen telefoon van brein is weer gezond; de rol gaat terug, en de opvolger krijgt zijn eigen rol weer.

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 22:59:37 Nieuwe versie vanzelf geladen; venv nagelopen, ARTEMIS start binnen een minuut weer als hij aan stond.