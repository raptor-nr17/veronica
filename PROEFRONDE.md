# Proefronde voor Claude in Chrome op de echte Veronica

Dit is de vaste lijst waarmee Claude (in Chrome op de Chromebook, op de echte Veronica-site (GitHub Pages)) autonoom elke
knop en werking van Veronica nakijkt. Elke knop heeft een vaste `data-proef`-naam, zodat Claude hem betrouwbaar vindt,
ook als de id of de tekst verandert. De lijst en de knoppen worden gelijk gehouden door `check_proefronde.js`: elke
`data-proef` in de pagina staat hier, en elke regel hier wijst een bestaande `data-proef` aan.

## Hoe Claude dit draait

1. Open Veronica, zet `localStorage.taal = 'nl'` en open de **veilige proefstand**: `?proef=1` (of
   `localStorage['veronica-proef'] = '1'`). In die stand doet geen enkele knop iets dat naar buiten gaat of iets wist —
   een roep, een wis, een herstel en elke betaal-/berichtactie worden alleen GEMELD ("proefstand: niet echt gedaan"),
   nooit uitgevoerd. Alles wat alleen de pagina tekent werkt wel echt, zodat je het resultaat ziet.
2. Loop de tabel af. Vind een knop met `document.querySelector('[data-proef="<naam>"]')`, klik hem, en kijk of je ziet
   wat in "verwacht" staat. Groen = je ziet het; rood = niet, of er staat een fout in de console.
3. Meld per regel groen/rood in één zin. Nooit de gevaarlijke rijen buiten de proefstand draaien.

## De lijst zelf is ook in Veronica te zien

Achter **Meer** staat de knop **Proefronde** (`data-proef="proefronde-tonen"`): die toont deze lijst in de pagina, zodat
een mens dezelfde ronde met de hand kan lopen.

## Veilig / niet zomaar te testen

Deze acties raken echte dingen (privé-inhoud wissen, een herstel, geld of berichten). Ze staan in de tabel met
**[veilig-alleen-proefstand]**: draai ze ALLEEN met `?proef=1`, waar ze niet echt uitgevoerd worden.

## De tabel

| data-proef | scherm | wat je doet | verwacht (groen) | let op |
|---|---|---|---|---|
| `tab-live` | kop | klik Live | het hoofdscherm staat vooraan, met de vorm bovenaan | |
| `tab-gesprek` | kop | klik 💬 Gesprek | het gesprekscherm komt in beeld, met bovenaan of het brein antwoordt | |
| `gesprek-stuur` | Gesprek | typ een vraag en klik Stuur | je vraag staat rechts; het antwoord van het brein verschijnt links woord voor woord, daaronder wie antwoordde en hoe snel | zonder brein een eerlijke zin |
| `gesprek-stop` | Gesprek | klik Stop terwijl het brein schrijft | het schrijven stopt; wat er al stond blijft staan met "gestopt" | alleen zichtbaar tijdens een antwoord |
| `gesprek-nieuw` | Gesprek | klik Nieuw gesprek | het gesprek is leeg; het brein begint zonder de vorige beurten | |
| `meer-openen` | kop | klik Meer | het Meer-scherm (`#scherm-meer`) komt in beeld | |
| `praat-tik` | Praten (bij het openen) | tik op de grote knop "Tik om te praten" | Veronica zegt hardop "Goedendag meneer, waarmee kan ik van dienst zijn?" en gaat daarna luisteren; de knop verdwijnt, en eronder staat welke telefoon antwoordt | als app op het beginscherm komt de groet zonder tik |
| `luisterstand` | Praten (eerste scherm) | kijk naar de regel onder "Antwoord van"; staat er "Tik hier", tik erop | "Ik luister. Zeg \"Veronica\" ..." met een ademende stip; bij een geweigerde microfoon zegt de regel hoe je het slotje links van het adres op Toestaan zet | de browser vraagt eerst om de microfoon |
| `versie-nu` | Praten (eerste scherm) | alleen zichtbaar als er een nieuwere Veronica op de site staat; tik "Nu verversen" | Veronica laadt opnieuw en de versieregel zegt "de nieuwste" | doet niets in de proefstand behalve herladen |
| `vorm` | Live | klik op de levende vorm | Veronica gaat luisteren (de spraakzin verandert naar "Luisteren…" of "kan hier niet") | geen telefoon nodig |
| `mic` | Live | klik de microfoon | zelfde als de vorm: ze luistert (vraagt pas dán toestemming) | |
| `voorlezen` | Live | stel een vraag; klik ▶ Lees voor bij het antwoord | de Chromebook leest het antwoord voor met een Nederlandse stem die op deze computer zelf draait; nog eens klikken = stoppen; zonder lokale stem een eerlijke zin | |
| `vraag` | Live | typ iets in het hoofdveld en klik Vraag | de vraag verschijnt; zonder telefoon een eerlijke zin "geen telefoon" | |
| `start-stop` | Live | klik Start/Stop | de stand wisselt (aan↔uit), de vorm kleurt mee | |
| `stemproef` | Live | klik Stemproef | je hoort een zin in Veronica's stijl ("De Cat is weer koel…") met de gekozen stem | geluid aan |
| `noodstop` | Live | klik de noodstop | er komt een bevestiging; pas de tweede tik stopt alles | zie `noodstop-bevestig` |
| `noodstop-bevestig` | Live | bevestig de noodstop | alles staat uit; Veronica zegt het in één regel | **[veilig-alleen-proefstand]** buiten proef stopt dit echt werk |
| `rek-vanzelf` | Live | klik "Rek vanzelf" (alleen zichtbaar als hij UIT staat) | hij gaat aan; de knop verdwijnt (563/559-regel) | knop bestaat alleen bij UIT |
| `pantser` | Meer | klik Pantser | de pantserstand wisselt; de tegels tonen wie meedoet | |
| `alle-schermen` | Meer | klik Alle rekschermen meekijken | alle rektelefoons (nooit de F8) gaan meekijken; nog een tik zet ze uit | |
| `motor-alle` | Meer | klik "Motor voor iedereen" (alleen met pantser aan) | per klare telefoon een roep `motor-aan` | **[veilig-alleen-proefstand]** stuurt anders echt naar de telefoons |
| `roep` | Meer | klik Roep de rij op | de telefoons worden geroepen | **[veilig-alleen-proefstand]** echte roep naar buiten |
| `wand` | Meer | klik Wandstand | `body` krijgt de klasse `wand`, de vorm vult het scherm | |
| `zoek` | Meer | typ een zoekvraag en klik Zoek | de zoekstapel verschijnt; zonder telefoon een eerlijke zin | **[veilig-alleen-proefstand]** echte zoekopdracht naar de telefoons |
| `proefronde-tonen` | Meer | klik Proefronde | deze lijst verschijnt in de pagina | |
| `zelftest-knoppen` | Meer | klik "Veronica checkt zichzelf" | een verslag verschijnt: hoeveel knoppen er zijn, hoeveel zichtbaar, en welke zichtbare knop onder iets anders ligt (stuk) | geen telefoon nodig; klikt niets echt aan |
| `luistermodel` | Meer | klik "Haal het luistermodel op" (bij Spraak) | de stand gaat naar "wordt opgehaald"; na afloop "staat klaar" en de knop verdwijnt | 641: haalt eenmalig het Whisper-model op (±75 MB); met internet |
| `altijd` | Meer | klik "Altijd luisteren" (bij Spraak) | de knop wisselt tussen aan en uit; aan = Veronica luistert naar haar naam zonder dat je een knop indrukt; uit = de microfoon gaat echt dicht | 678/389: standaard aan; verstaan gebeurt op deze computer zelf |
| `spraak-lokaal` | Meer | kijk bij "Spraak op deze computer" (klik alleen met de eigenaar erbij) | er staat of de spraak klaargezet is; de knop zet hem klaar (na ja) of begint de proef van twintig zinnen | **[veilig-alleen-proefstand]** haalt een half gigabyte op, of neemt de stem van de eigenaar op (blijft op deze computer) |
| `spraak-wis` | Meer | klik "Wis mijn opnames" (alleen na een proef te zien) | de uitslag en de opnames zijn weg | **[veilig-alleen-proefstand]** wist de opnames van de eigenaar |

## Nieuwe knop erbij

Een nieuwe knop op Live of Meer krijgt een `data-proef`-naam én een regel in deze tabel; anders valt `check_proefronde.js`
om. Raakt de knop iets echts naar buiten of iets wat wist, zet dan **[veilig-alleen-proefstand]** erbij en zorg dat de
proefstand (`Proef.aan`) hem neutraliseert.
