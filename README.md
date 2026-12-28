# P-Runners Stories

Et 2D-actionspil til browseren, baseret på vores egne P-Runners-kortfilm fra Haase Arts.
Anders var organisationens bedste lejemorder, indtil chippen i hans nakke brændte sammen. Nu har de taget Esmeralda, og med Martin på linjen skal han hente hende hjem.

1. **Græsplænen:** kæmp dig hen til bygning K14, og tag nøglen fra håndlangeren, der vogter døren.
2. **Organisationen:** snig dig ind, overlev baghold, slås med Pablo på næverne, og stop direktøren.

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
| Skyd | Venstre museknap (K skyder uden mus) | LT + RT |
| Slå (fire slag i træk for combo) | Højre museknap / F | RT uden LT, eller RB / tryk på højre stick |
| Slå en vagt ud, der ikke har set dig | Slå bagfra | Slå bagfra |
| Spark op / stamp ned / fejespark | W + slå / S + slå i luften / slå, mens du er dukket | Op / ned + RT |
| Springende slag | Slå under sprint | RT under sprint |
| Lad våbnet | R | X |
| Special, når den gule måler er fuld | Q | Y |
| Pause | Esc / P | Menu |

PlayStation-controllere virker også. Knapperne sidder samme sted: kryds = A, cirkel = B, firkant = X, trekant = Y.
Tryk på en knap, så skifter spillet selv til controller. Brug Chrome eller Edge for bedst understøttelse.

### Mobil og tablet

Åbn spillets link på telefonen. Knapperne kommer frem af sig selv, og spillet ligger altid på tværs, også når rotationen er låst.

| Handling | Sådan |
| --- | --- |
| Løb, gå, sprint | Venstre tommel er et joystick. Træk lidt for at gå og langt for at sprinte |
| Hop, slå, special | Hop, Slå og Special (lyser, når måleren er fuld) |
| Skyd | Hold Skyd nede. Våbnet sigter selv |
| Duk dig, rul | Duk. Mens du løber, bliver knappen til Rul |
| Nævekampen | Knapperne skifter til 1-4 (slag og spark), Parer, Rul og Næveregn. Joystick op og ned er hop og duk |
| Cutscenes | Tryk for næste billede, eller Spring over |

På Android går spillet i fuld skærm ved første tryk. På iPhone fylder det hele skærmen, hvis du vælger **Del > Føj til hjemmeskærm** i Safari og åbner det derfra.

### Nævekampen mod Pablo

| Handling | Tastatur og mus | Xbox-controller |
| --- | --- | --- |
| Venstre / højre slag | U / I, eller højre museknap | X / Y |
| Venstre / højre spark | J / K, eller venstre museknap | A / B |
| Parer (i sidste øjeblik: perfekt parade) | Hold Shift, eller hold væk fra ham | Hold LT, eller hold væk fra ham |
| Hop / duk | W / S | Stick op / ned |
| Rul | Mellemrum | RB eller LB |
| Spring frem eller tilbage | To hurtige tryk på A eller D | To hurtige vip med sticket |
| Kast | U + J | X + A |
| Næveregn, når den gule måler er fuld | Q | RT |

Knapperne sættes sammen til kombinationer, fx venstre slag, højre slag, venstre spark, højre spark = snurrespark. Hele listen står i pausemenuen under **Nævekamp**.

Ctrl bruges ikke til at dukke sig, fordi Ctrl+W lukker fanen i browseren.
Musik, effekter og vibration skrues op og ned under **Indstillinger**, også fra pausemenuen.
Spillet gemmer selv ved hvert checkpoint, og **Fortsæt** på forsiden starter derfra.
Anders spilles med historie. Bob og Pablo spiller de samme baner uden cutscenes.

## Ret i spillet

| Fil | Indhold |
| --- | --- |
| `js/looks.js` | **Hår, hud og tøj på alle figurer i banen** |
| `js/story.js` | **Cutscenes, rulletekster (`ROLLTEXT`) og figurernes historie.** Hver linje er ét kameraskud med billede, replikker og beskæring |
| `js/level.js` | Begge baner (`LEVELS`), fjendernes placering og Martins beskeder |
| `js/player.js` | De spilbare figurer og deres evner. Nævekampens slag og kombinationer står i `FIGHT` og `COMBOS` |
| `js/enemies.js` | Vagter, lejemordere og bosser |
| `js/audio.js` | Hvilke dele af numrene der spilles hvor, lydstyrke og lydeffekter |
| `js/main-theme.js`, `js/theme.js` | P-Runners Main Theme (menu, åbning og slutning) og Mission Theme (resten), pakket ind af `tools/pak-musik.js` |
| `assets/` | Cover, figurark og baggrunde. Cutscene-billederne ligger i `assets/scener` (lavet med Magnific) |
| `js/art.js` | Figurtegning og baggrund |
| `js/anim.js` | **Bevægelser: løb, slag, spark, hop og fald** |
| `js/start.js`, `js/logo.js` | Opstarten med logoet, gemt spil og fuld skærm. Logoet er lavet ud fra jeres svg-filer |
| `js/main.js`, `js/core.js` | Menuer, HUD, kamera, input og kollision |
| `js/touch.js`, `css/style.css` | **Knapper og skærm på mobil** |
| `tools/` | Lokal server og testbot til udvikling |

## Læg en ny version på GitHub

Kør `node tools/udgiv.js "Hvad er ændret"`. Den sender kun de filer, der er ændret, og siden opdaterer sig selv efter et par minutter. Det kræver GitHub CLI (`gh`), som er logget ind.

Mappen `Music` bliver på computeren. Begge numre ligger allerede i `js`. Skift nummer med `node tools/pak-musik.js "Music/filnavn.mp3" main` eller `mission`, og ret tiderne under `PARTS` i `js/audio.js`.
