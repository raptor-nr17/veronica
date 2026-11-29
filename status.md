# Stand van het rek

Gemaakt 29-11-2026 17:10 (tijd van de Chromebook). Alleen om te lezen; elke tien minuten nieuw.

## Welke rollen antwoorden
- brein: nee
- controle: ja
- verdeler: ja
- bibliothecaris: nee
- reserve-bibliothecaris: nee

## Weg volgens de beheerder
- telefoon 1: geen eigen adres bekend; op Tailscale: <adres> offline
- telefoon 2: geen eigen adres bekend; op Tailscale: <adres> offline
- een telefoon stond op slot met een code na een herstart: een keer ontgrendelen

## Verdeler: geheugen
- nog niet gemeten (wordt gemeten als de waakhond de verdeler start)

## Leesproef
- 13:41:29 Leesproef: de meting van de huidige opstelling kwam niet rond; NIET afgevinkt, de volgende keer opnieuw.

## Zelfstandigheidsproef
- Zelfstandigheidsproef 29-11 14:42: 6 van 8 goed (zonder Claude, het internet uit voor de console).
  - ✓ **offline**: de console weigert nu elke verbinding naar buiten deze computer
  - ✓ **rollen**: antwoorden op hun poort: brein ja, controle ja, verdeler ja, bibliothecaris ja
  - ✓ **gewone vraag**: HTTP 200 in 27.8 s, bron brein, kennis op betekenis, 3.27 tok/s: De controle-telefoon controleert de antwoorden van het brein met een ander taalmodel en zegt of ze kloppen.
  - ✓ **controle**: oordeel van de controle-telefoon: klopt
  - ✓ **bibliothecaris**: de kennis gekozen op betekenis

## Eerste woord (vaste meting, nieuwste)
- 29-11 13:32 | Qwen3-4B-Q4_0.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | lezen 19.9 tok/s (1496 tokens) | schrijven 4.60 tok/s (middelste van 3, spreiding 0.16) | eerste woord 75.2 s, met cache 0.3 s | nieuwe vraag 2.1 s (24 tokens gelezen) | belasting 15.71; klok grote kern 1.
- 29-11 13:41 | Qwen3-4B-Q4_0.gguf, kernen f0 4, llama.cpp dotprod, -fa on -ctk q8_0 -ctv q8_0 | meting mislukt (URLError)
- opwarmen: 29-11 14:10 | 1 tokens gelezen in 0.2 s (teruggezet uit het bestand in 0.2 s)
- opwarmen: 29-11 14:16 | 1 tokens gelezen in 0.2 s

## Lesrij 9 (het fout-dagboek)
- nog geen les sinds het meldkanaal er is

## Laatste fout
- 13:41:29 Leesproef: de meting van de huidige opstelling kwam niet rond; NIET afgevinkt, de volgende keer opnieuw.

## Overname en niveau van slimheid
- niveau: klein (Klein model: het brein is weg; de controle of de verdeler valt in.)
- brein wordt waargenomen door een opvolger, sinds 29-11 16:56
- 29-11 16:48:26 | het model voor controle staat klaar op opvolger 2 (gemma-3-1b-it-Q4_K_M.<toestel>).
- 29-11 16:49:50 | het model voor verdeler staat klaar op opvolger 1 (Qwen3.5-0.8B-Q4_0.<toestel>).
- 29-11 16:56:29 | brein was 362 s weg; de opvolger een telefoon neemt het over (met het model dat daar klaar staat).

## Overname-proef (nagebootste storing)
- nog niet gedraaid

## ARTEMIS doet nu
- niets bijzonders (de gewone ronde)
- laatste regel in het logboek: 17:08:41 Bibliothecaris: de Cat antwoordt al 11 minuten niet; de reserve start op de controle-telefoon (eigen map en poort, de controle blijft draaien).