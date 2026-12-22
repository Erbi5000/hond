# Mijn Puppy

Verzorgspel: kies een puppy (Duitse herder, Siberische husky, golden retriever, Australian shepherd, tekkel of Berner sennen), geef hem een naam en zorg ervoor.

- Staand formaat, installeerbaar als app (PWA), werkt offline.
- Echte klok in vier dagdelen: ochtend 7-12, middag 12-17, avond 17-22, nacht 22-7. Zelf doorklikken kan altijd. Gemiste dagdelen: de familie doet de basis (eten, plassen). `?test` zet de echte klok uit.
- Zindelijk maken (blaas loopt op na eten, drinken, spelen en slapen), nachten (bench naast bed, wekker, piepen), 4/3/2 maaltijden, entingen 6/9/12 weken en na 1 jaar, ontwormen, chip binnen 14 dagen, puppycursus.
- Minispellen: loopspel bij uitlaten (springen, plas- en poepstop, kat), gooispel bij spelen (mikken met een boog, wind).
- Rasverschillen in `data.js` (`RASSEN[..].e`): energie, hersenwerk, leren, eigenwijs, vacht, eetlust, blaffen, jagen, grootte.
- Opslag: localStorage `hond.<ras>.v1`. Niet hernoemen.
- Feiten: LICG (huisdierenbijsluiter hond, Hoera een pup).

## Bestanden
- `data.js` rassen, kunstjes, spelletjes, spullen, ziektes, weetjes, vragen.
- `hond.js` getekende honden (SVG), tijdelijk tot de Gemini-foto's er zijn.
- `mini.js` loopspel en gooispel (canvas).
- `game.js` spel, tijd, nachten, gebeurtenissen, boek.
- **Bij elke update `CACHE` in `sw.js` ophogen.**

## v6 (20 dec)
- extra.js: geluid (WebAudio, aan/uit in menu), dagdoelen met topdag en reeks, 22 stickers (tab Stickers in het boek), wolkje boven de hond met wat hij nodig heeft, hartjes bij aaien, confetti.
- Kamer groter (foto mag tot 33% hoger, zijkanten vallen weg; SCF in game.js). Meters als balkjes, tik voor uitleg.
- v7 (20 dec): loopspel met combo, bal, struikelen, kantelen, eindscherm met sterren; gooispel met doelvlag en ringen, uitzoomen bij mikken, TIK om te springen, punten per worp. Effecten (FX) en eindScherm in mini.js.

## v8 (20 dec)
- Verrassingshond is nu de Berner sennen (`berner`, kleuren dk/bb, SVG-patroon berner). Corgi niet meer te kiezen; bestaande corgi blijft speelbaar via ALLE_IDS. Berner-gebeurtenissen (hitte, karretje) en weetjes. Prompts 18a-c. Cache hond-v8.
- v10 (20 dec): loopspel met bewegende omgeving (tekenGang: foto als gang van grond + wanden, opnieuw geprojecteerd met de afstand, zachte naad). Gooispel: foto vult scherm, camera houdt alles in beeld, punten op landingsplek, springen met vertraagd beeld en hoogte op maat. Berner-foto's (18a-c). Cache hond-v10.
- v16 (22 dec): uitlaten in echt 3D (`wereld.js` met three.js, MIT, in `lib/`): straat, park en losloopveld met zon, schaduw, lantaarns, regen en avond. `loop.js` houdt de spelregels. `?plat` of een toestel zonder WebGL2: de oude tekening. Texturen `art/t_*` zijn zelf gemaakt. Cache hond-v16.
- v17 (22 dec): Berner sennen is een gewone keuze (geen verrassingskaart meer). Cache hond-v17.
- v18 (22 dec): knop Afsluiten op het beginscherm (bewaart, geluid uit, `window.close()`; lukt dat niet, dan een afscheidsscherm). Cache hond-v18.
- v19 (22 dec): nieuw app-icoon (Berner-puppy, gemaakt met beeldtools/icoon.py). Cache hond-v19.
- v20 (22 dec): eigen 3D-handen (`ic_hand` rug, `ic_vuist` touw, `ic_palm` pootje) en slapen in de bench met camera dichterbij (`benchGroot`, `benchCamera` in game.js). Cache hond-v20.
- v21 (22 dec): wit tussen poten en langs de vacht weggehaald bij alle rassen (beeldtools/wit/weg.py). Portretrondjes gecentreerd. Cache hond-v21.
- v22 (22 dec): `bewaar.js`: reservekopie in IndexedDB met automatisch herstel, controle of bewaren lukt, puppycode om een hond mee te nemen (iOS: app op het beginscherm heeft eigen opslag), tips op iPhone, en een puppy wordt al bij de naam bewaard. In de Claude-link op iOS een waarschuwing (opslag in een iframe is daar niet blijvend, WebKit-bug 181850). Cache hond-v22.
- v23 (22 dec): `levend.js`: de hondenfoto's leven in de kamer en op het beginscherm (WebGL2: ademen, knipperen, hoofd draaien, kwispelen, lopen, komen als je op de vloer tikt; `?stil` zet het uit). `seizoen.js`: kijkt naar de echte datum: sneeuw buiten het raam en in het uitlaatspel, kerstboom (6 dec t/m 6 jan), donkere ramen in de avond, bloesem en herfstkleuren, en leermomenten over kerst, sneeuw en vuurwerk. Testen met `?test&dag=12-25`. Cache hond-v23.
- v24 (22 dec): de hond blijft in elke houding even groot (`FOTO_F`: per ras en leeftijd gemeten aan de kop) en krimpt achterin de kamer minder (`hondSchaal`). Lopen hersteld: door een CSS-overgang liep hij op de plaats en versprong hij daarna. Naad tussen staart en bil dicht, halsbanden golden retriever helemaal gekleurd. Cache hond-v24.
