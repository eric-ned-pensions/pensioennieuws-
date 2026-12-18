# Pensioennieuws

Wekelijks pensioennieuwsoverzicht, gepubliceerd via Netlify op https://pensioennieuws.netlify.app.

- `/JAAR/week-NN/index.html`: een editie. Zelfstandige HTML met inline styles, zodat dezelfde opmaak ook in de e-mail werkt.
- `/index.html`: het archief.
- `/assets/site.js`: gedeeld script, door elke editie en het archief geladen. Maakt rubrieken inklapbaar (titels zichtbaar, samenvatting via "lees meer"), voegt een zoekbalk en navigatie toe en opent een item via `#id`. Zonder JavaScript blijft elke pagina volledig leesbaar.
- `/zoeken/`: zoekt in alle edities die in het archief staan. Er is geen aparte index nodig.
- `/agenda/`: toont de data uit `/agenda/agenda.json` (deadlines, ingangsdata, peildata, geplande publicaties), met export naar de agenda (.ics).

## Opbouw van een item

Elk nieuwsitem is één alinea in deze vorm, anders herkennen site.js en de zoekpagina het niet als item:

    <p><b style="color:#0C2340;">Titel</b><br><span style="color:#B67E12;font-size:12px;">datum | bron</span><br>
    Samenvatting.<br>
    <a href="...">Link</a> | <a href="...">Link</a></p>

Andere alinea's in een rubriek gelden als toelichting. Het item-id voor directe links is de titel in kleine letters, zonder accenten, met andere tekens dan letters en cijfers vervangen door `-`, maximaal 80 tekens (zie `slug` in site.js). Een rubriek is bereikbaar via `#r-` plus de slug van de rubrieknaam zonder Romeins cijfer, bijvoorbeeld `#r-rechtspraak`.

## Agenda

`agenda/agenda.json` bevat `bijgewerkt` (JJJJ-MM-DD) en `items`, elk met `date`, `title`, `category` (Wetgeving, Toezicht, Wtp-transitie, Bedrijfstakpensioenfondsen of Rechtspraak), `type` (deadline, ingang, peildatum, publicatie of uitvoering), `note`, en waar mogelijk `edition` (bijvoorbeeld `/2026/week-50/`), `item` (het item-id) en `source` (`text`, `href`). Verstreken data blijven staan; de pagina toont ze onder "Verstreken data".

## Labels, delen en bewaren

- Labels per item worden automatisch toegekend op trefwoorden (zie `LABELS` in site.js). Een item kan ze ook expliciet krijgen met `data-labels="Fiscaal, Werkgevers"` op de `<p>`; dan gelden alleen die. Vaste labels: Fiscaal, DGA's, Werkgevers, Verzekerde regelingen, Bpf, Wtp-transitie, Nabestaanden, Arbeidsongeschiktheid, Zelfstandigen, AOW. Klikken op een label toont alle items met dat label (`/zoeken/?l=`).
- Delen gebruikt het deelmenu van het toestel als dat er is, anders wordt de link gekopieerd. "Mail" opent een e-mail met titel en link.
- Bewaren slaat items op in de browser (localStorage) en is alleen op dat apparaat zichtbaar, op `/bewaard/`.
- Onderaan elke pagina staat een navigatiebalk: Deze week (meest recente editie), Zoeken, Agenda, Bewaard, Archief.

## Kerncijfers

`/kerncijfers/` bevat het overzicht "Kerncijfers 2027" (fiscale en sociale kerncijfers, uitkeringsbedragen en normbedragen per 1 januari 2027), met de pdf `/kerncijfers/Kerncijfers-2027.pdf` om te downloaden. De cijfers voor 2027 zijn op 18 december 2026 gecontroleerd aan de hand van CAP V&A 26-008, de Rekenregels per 1 januari 2027 (met bijlagen), "Uitkeringsbedragen per 1 januari 2027" van SZW, CBS en AWVN (RVU). Bedragen die het CAP voorlopig noemt, hebben het label "voorlopig".
