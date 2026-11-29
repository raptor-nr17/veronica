# Wat Claude nu doet

Bijgewerkt 29-11-2026 (Nederlandse tijd). Alleen om te lezen. De stand van het rek zelf staat in `status.md` (ARTEMIS, elke tien minuten).

## Nu
- Het meldkanaal (678/134) is gebouwd: de volledige testreeks loopt; daarna gaat het live via Pages en haalt ARTEMIS het bij het bijwerken op.
- Daarna verder met de nachtlijst: de zelfstandigheidsproef na de wijzigingen nakijken, en het koude eerste woord meten (voor en na).

## Klaar vannacht
- 678/130: de verdeler start ook bij krap geheugen (kleinere context, anders kiest de rol zelf een kleiner model).
- 678/131: lokaal tegen Gemini per stap gemeten (aantal en gemiddelde tijd per dag, in de Status).
- 678/132: de zelfstandigheidsproef draait opnieuw na elke wijziging aan het brein of ARTEMIS (hoogstens eens per uur).
- 678/133: het brein bewaart het ingelezen vaste begin en zet het na een start terug (het koude eerste woord).

## Open
- Het meldkanaal heeft nog een schrijftoken nodig: een fine-grained token met alleen "Contents: read and write" op deze repo, een keer
  geplakt in de ARTEMIS-console bij "Meldkanaal" (knop "Bewaar en meld nu"). Zonder token komt er geen status.md.
- De JARVIS-app met de controle van poort 5555 elk kwartier: wacht op een ja van de eigenaar.
- De AI-gids op de server naar de lokale AI: een nieuwe app en een server-uitrol (pas na 1 december).
- Een telefoon met een code moet na een herstart een keer ontgrendeld worden.
