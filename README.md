# P-Runners Stories

Et 2D-actionspil til browseren, baseret på vores egne P-Runners-kortfilm fra Haase Arts.
Anders var organisationens bedste lejemorder, indtil chippen i hans nakke brændte sammen. Nu har de taget Esmeralda, og med Martin på linjen skal han hente hende hjem.

1. **Græsplænen:** kæmp dig hen til bygning K14, og tag nøglen fra håndlangeren, der vogter døren.
2. **Organisationen:** snig dig ind, overlev baghold, slå Pablo, og stop direktøren.

Vagterne tager du undervejs. Håndlangeren, Pablo og direktøren er rigtige kampe: én lang runde med livsbjælker, kombinationer og en afslutning, når der står "Afslut ham!". Direktøren har tre liv: hans bjælke skal helt i bund tre gange (to gange på Nemt).

Ingen installation: dobbeltklik på `index.html`.

## Styring

| Handling | Tastatur og mus | Xbox-controller |
| --- | --- | --- |
| Løb | A / D | Venstre stick (vip let for at gå) eller styrekryds |
| Hop, salto i luften, væghop | Mellemrum / W | A |
| Parkour over lave forhindringer | Løb ind i dem | Løb ind i dem |
| Sprint | Hold Shift | Tryk på venstre stick (L3) |
| Rul (kan ikke rammes) | S, mens du bevæger dig, også dukket | B, mens du bevæger dig, også dukket (eller LB) |
| Duk dig og snig | C. C igen for at rejse dig | B, når du står stille. B igen for at rejse dig |
| Sigt | Mus | Hold LT. Våbnet låser på nærmeste fjende, højre stick sigter frit |
| Skyd | Venstre museknap (L skyder uden mus) | LT + RT |
| Slå (fire slag i træk) | Højre museknap / F. Eller U, I, J og K som i kampene | RT uden LT, eller RB / tryk på højre stick |
| Slå en vagt ud, der ikke har set dig | Slå bagfra | Slå bagfra |
| Slå oppefra / stamp ned / fejespark | W + slå / S + slå i luften / S + slå | Op / ned + RT |
| Parér en vagt | Hold Shift, når du står stille, eller hold væk fra ham | Hold væk fra ham |
| Springende slag | Slå under sprint | RT under sprint |
| Lad våbnet | R | X |
| Special, når den gule måler er fuld | Q | Y |
| Pause | Esc / P | Menu |

Med en PlayStation-controller viser spillet selv PlayStation-knapper i stedet. De sidder samme sted: kryds = A, cirkel = B, firkant = X, trekant = Y, L2 = LT og R2 = RT.
Viser det de forkerte, kan du vælge selv under **Indstillinger > Controller**.
Tryk på en knap, så skifter spillet selv til controller. Brug Chrome eller Edge for bedst understøttelse.

### Mobil og tablet

Åbn spillets link på telefonen. Knapperne kommer frem af sig selv, og spillet ligger altid på tværs, også når rotationen er låst.

| Handling | Sådan |
| --- | --- |
| Løb, gå, sprint | Venstre tommel er et joystick. Træk lidt for at gå og langt for at sprinte |
| Hop, slå, special | Hop, Slå og Special (lyser, når måleren er fuld) |
| Skyd | Hold Skyd nede. Våbnet sigter selv |
| Duk dig, rul | Duk. Mens du løber, bliver knappen til Rul |
| Kampene | Knapperne skifter til 1-4 (højt og lavt slag og spark), Parér, Løb, Kast og Næveregn. Joystick op og ned er hop og duk |
| Cutscenes | Tryk for næste billede, eller Spring over |

På Android går spillet i fuld skærm ved første tryk. På iPhone fylder det hele skærmen, hvis du vælger **Del > Føj til hjemmeskærm** i Safari og åbner det derfra.

### Kampene

| Handling | Tastatur og mus | Xbox-controller |
| --- | --- | --- |
| Højt slag / højt spark | U / I, eller højre / venstre museknap | X / Y |
| Lavt slag / lavt spark | J / K | A / B |
| Parér | Hold Shift, eller hold væk fra ham, når han slår | Hold LT, eller hold væk fra ham |
| Parér lavt | Hold ned samtidig | Hold ned samtidig |
| Hop / duk | W / S | Stick op / ned |
| Løb frem | Hold mellemrum | Hold RB |
| Kast | H | LB |
| Næveregn, når den gule måler er fuld | Q | RT |

Højden afgør, hvad der virker:

| Angreb | Stoppes af | Går igennem |
| --- | --- | --- |
| Højt | Stående parade, eller duk dig | |
| Midt | Begge parader | |
| Lavt | Lav parade, eller hop over | Stående parade |
| Oppefra (hammerslag, hopspark) | Stående parade | Lav parade |
| Kast | Duk dig | Begge parader |

Den, der parerer, får turen. Alle slag, kombinationer og specialangreb står under **Angrebsliste** i pausemenuen og under Styring, med styrke og hvor de rammer. Vagterne i banerne parerer efter samme regler.

Ctrl bruges ikke til at dukke sig, fordi Ctrl+W lukker fanen i browseren.
Musik, effekter og vibration skrues op og ned under **Indstillinger**, også fra pausemenuen.
Spillet gemmer selv ved hvert checkpoint, og **Fortsæt** på forsiden starter derfra.
Der er fire sværhedsgrader: Nemt, Mellem, Svært og Legendarisk. Du vælger, når du starter et nyt spil, og kan skifte under **Indstillinger**, eller når du har tabt.
Anders spilles med historie. Bob og Pablo spiller de samme baner uden cutscenes.

## 3D-sandbox

**3D-sandbox** på forsiden er en lille grå 3D-bane, hvor man kan gå frit rundt med Anders. Den ligger i `3d-sandkasse` og virker med tastatur og mus, controller og på mobil.

## Ret i spillet

| Fil | Indhold |
| --- | --- |
| `js/moves.js` | **Alle slag, spark og kombinationer:** skade, rækkevidde og højde. Her er også skærmen Angrebsliste |
| `js/fight.js` | **Kampene:** liv, parade, livsbjælker, og hvor svære modstanderne er (`STYLES` og `POWER`) |
| `js/grader.js` | **De fire sværhedsgrader** og alle deres tal |
| `js/looks.js` | Navne og farver |
| `js/story.js` | **Cutscenes, rulletekster (`ROLLTEXT`) og figurernes historie.** Hver linje er ét kameraskud med billede, replikker og beskæring. Kun spilleren skifter videre |
| `js/level.js` | Begge baner (`LEVELS`), fjendernes placering og Martins beskeder |
| `js/player.js` | De spilbare figurer og deres evner. |
| `js/enemies.js` | Vagterne i banerne |
| `js/audio.js` | Hvilke dele af numrene der spilles hvor, lydstyrke og lydeffekter |
| `js/main-theme.js`, `js/theme.js` | P-Runners Main Theme (menu, åbning og slutning) og Mission Theme (resten), pakket ind af `tools/pak-musik.js` |
| `js/lyde.js` | Klip med skud, slag, spark og fald. Hvilken lyd der hører til hvad, står under `REC` i `js/audio.js` |
| `assets/` | `krop-*.webp` er figurernes kropsdele, `vaaben` deres våben, `stage-*` kampenes scener, `bg-*` banernes baggrunde, og `ting` og `natur` er genstandene. Cutscene-billederne ligger i `assets/scener`. Alt er lavet med Magnific |
| `js/frames.js` | Hvor hver genstand ligger på arkene. Rettes ikke i hånden |
| `js/art.js` | Indlæsning af billeder, portrætter og baggrunde |
| `js/rig.js` | Figurernes skelet: samler kropsdelene med bøjelige led og holder våbnet |
| `js/figur3d.js` | 3D-figuren (Anders): vælger den rigtige optagede bevægelse og tegner ham. Virker 3D ikke, bruges den tegnede figur |
| `js/krop3d.js`, `js/anders3d.js`, `js/bevaegelser3d.js` | Tegneren, modellen og de optagede bevægelser (skal ikke rettes i hånden) |
| `js/anim.js` | **Bevægelser:** stillinger for hvert slag (`HIT`), fald og kast (`SEQ`), gang, løb og hop (`MOTION`). Spillet regner selv overgangene ud |
| `js/effekter.js` | Mundingsild, gnister, hylstre, røg og dybden i forhindringerne |
| `js/start.js`, `js/logo.js` | Opstarten med logoet, gemt spil og fuld skærm. Logoet er lavet ud fra jeres svg-filer |
| `js/main.js`, `js/core.js` | Menuer, HUD, kamera, input og kollision |
| `js/touch.js`, `css/style.css` | **Knapper og skærm på mobil** |
| `tools/` | Lokal server og testbot til udvikling |

## Læg en ny version på GitHub

Kør `node tools/udgiv.js "Hvad er ændret"`. Den sender kun de filer, der er ændret, og siden opdaterer sig selv efter et par minutter. Det kræver GitHub CLI (`gh`), som er logget ind.

Mapperne `Music` og `Sound effects` bliver på computeren. Begge numre ligger allerede i `js`. Skift nummer med `node tools/pak-musik.js "Music/filnavn.mp3" main` eller `mission`, og ret tiderne under `PARTS` i `js/audio.js`.
