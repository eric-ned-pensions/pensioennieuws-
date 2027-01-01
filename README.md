# Pensioennieuws

Wekelijks pensioennieuwsoverzicht, gepubliceerd via Netlify op https://pensioennieuws.netlify.app.

- `/JAAR/week-NN/index.html`: een editie. Zelfstandige HTML met inline styles, zodat dezelfde opmaak ook in de e-mail werkt.
- `/index.html`: het archief.
- `/assets/site.js`: gedeeld script, door elke editie en het archief geladen. Maakt rubrieken inklapbaar (titels zichtbaar, samenvatting via "lees meer"), voegt een zoekbalk en navigatie toe en opent een item via `#id`. Zonder JavaScript blijft elke pagina volledig leesbaar.
- `/zoeken/`: zoekt in alle edities die in het archief staan. Er is geen aparte index nodig.
- `/jaaroverzicht/`: het jaaroverzicht pensioenen 2026 per thema, met de pdf `Jaaroverzicht-pensioenen-2026.pdf` om te downloaden.
- `/agenda/`: toont de data uit `/agenda/agenda.json` (deadlines, ingangsdata, peildata, geplande publicaties), met export naar de agenda (.ics).

## Opbouw van een item

Elk nieuwsitem is één alinea in deze vorm, anders herkennen site.js en de zoekpagina het niet als item:

    <p><b style="color:#0C2340;">Titel</b><br><span style="color:#B67E12;font-size:12px;">datum | bron</span><br>
    Samenvatting.<br>
    <a href="...">Link</a> | <a href="...">Link</a></p>

Andere alinea's in een rubriek gelden als toelichting. Het item-id voor directe links is de titel in kleine letters, zonder accenten, met andere tekens dan letters en cijfers vervangen door `-`, maximaal 80 tekens (zie `slug` in site.js). Een rubriek is bereikbaar via `#r-` plus de slug van de rubrieknaam zonder Romeins cijfer, bijvoorbeeld `#r-rechtspraak`.

## Adviesbureaus en actuariële bureaus

Publicaties van adviesbureaus en actuariële bureaus (zoals Bell, Mercer/Marsh en andere) mogen als nieuws worden opgenomen, met de naam van het bureau als bron, als het gaat om onderzoek, cijfers of analyses die voor de pensioenpraktijk relevant zijn (bijvoorbeeld dekkingsgraadramingen, kostenonderzoek, indexen en rapporten). Geen reclame of commerciële aanbiedingen. Auteursnamen van publicaties en artikelen (ook bij Financieel Actief, Pensioen & Praktijk en Dirkzwager) mogen worden genoemd, net als het bureau waar een auteur werkt. Privépersonen die partij zijn in een procedure worden niet bij naam genoemd. "aeconsultancy" en "Pensioennavigator" worden niet genoemd.

## Bronnen die niet worden gebruikt

Activistische of ideologische websites zijn geen bron voor items of links, ook niet als secundaire bron. Dat geldt in elk geval voor:

- Cultuur onder Vuur (cultuurondervuur.nl), een campagnewebsite van Stichting Civitas Christiana;
- NieuwRechts (nieuwrechts.nl);
- De Dagelijkse Standaard (dagelijksestandaard.nl).

Een onderwerp dat alleen via zo'n site naar voren komt, wordt alleen opgenomen als een primaire bron of serieuze vakpers het bevestigt, en dan met die bron als link.

## Agenda

`agenda/agenda.json` bevat `bijgewerkt` (JJJJ-MM-DD) en `items`, elk met `date`, `title`, `category` (Wetgeving, Toezicht, Wtp-transitie, Bedrijfstakpensioenfondsen of Rechtspraak), `type` (deadline, ingang, peildatum, publicatie of uitvoering), `note`, en waar mogelijk `edition` (bijvoorbeeld `/2026/week-50/`), `item` (het item-id) en `source` (`text`, `href`). Verstreken data blijven staan; de pagina toont ze onder "Verstreken data".

## Labels, delen en bewaren

- Labels per item worden automatisch toegekend op trefwoorden (zie `LABELS` in site.js). Een item kan ze ook expliciet krijgen met `data-labels="Fiscaal, Werkgevers"` op de `<p>`; dan gelden alleen die. Vaste labels: Fiscaal, DGA's, Werkgevers, Verzekerde regelingen, Bpf, Wtp-transitie, Nabestaanden, Arbeidsongeschiktheid, Zelfstandigen, AOW. Klikken op een label toont alle items met dat label (`/zoeken/?l=`).
- Delen gebruikt het deelmenu van het toestel als dat er is, anders wordt de link gekopieerd. "Mail" opent een e-mail met titel en link.
- Bewaren slaat items op in de browser (localStorage) en is alleen op dat apparaat zichtbaar, op `/bewaard/`.
- Onderaan elke pagina staat een navigatiebalk: Deze week (meest recente editie), Zoeken, Agenda, Bewaard, Archief.

## Kerncijfers

`/kerncijfers/` toont het overzicht "Kerncijfers 2027" (fiscale en sociale kerncijfers, uitkeringsbedragen en normbedragen), met een pdf om te downloaden.

- Alle cijfers staan in `kerncijfers/data.json`. Pas alleen dat bestand aan en draai daarna `python3 tools/kerncijfers.py` (vereist reportlab). Het script maakt `kerncijfers/index.html` en de pdf opnieuw. De opmaak van de pagina staat in `tools/kerncijfers.css`.
- Een bedrag dat eindigt op ` (v)` is voorlopig: de pagina toont het label "voorlopig", de pdf "(v)". Wordt een bedrag definitief, haal dan ` (v)` weg en pas de noot aan.
- Werk bij elke wijziging `stand` bij, vul `bronnen` aan en voeg een regel toe aan `wijzigingen` (datum en wat er veranderde).
- Maatstaf voor afronding en weergave is het eigen overzicht "Kerncijfers 2027" van Eric Frans: berekende bedragen worden naar boven afgerond op hele euro's (zo is de maximale jaarruimte 2027 € 35.373, 30% van (€ 137.800 min € 19.892) = € 35.372,40), en de CPI-mutatie wordt in twee decimalen getoond. Een verschil van € 1 met een andere bron die afkapt, is geen reden voor correctie of voor een vraag in de mail.
- Bedragen die rechtstreeks volgen uit definitief vastgestelde AOW-bedragen (zoals de franchises 100/70 en 100/66,28) zijn definitief, ook als het CAP ze eerder voorlopig noemde.
- Elke tabel heeft een id; de tabel is bereikbaar via `/kerncijfers/#t-<id>`. De zoekpagina doorzoekt de tabellen via `data.json`.
- Voor een nieuw jaar: kopieer de opzet, pas `jaar`, `titel`, `pdf` en de kolommen aan en schuif de jaarkolommen een jaar op.
