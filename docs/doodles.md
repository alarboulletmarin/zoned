# Doodles : la direction artistique du Point

Le point vermillon du logo devient le personnage de l'app. La famille compte
19 doodles et 44 pictogrammes. Ce document dit ce qui les fait tenir ensemble,
et où les placer. Les jetons du système visuel sont dans `src/styles/design/`.

## Les six règles

**1. Le corps est le point du logo.** On l'étire, on le penche, on l'écrase.
On ne le remplace pas par une autre silhouette. Les membres et le visage lui
donnent une pose, le corps garde la présence du point.

**2. La couleur est en retard sur le trait.** Le décalage de l'aplat suit
l'effort : nul au repos et en Z1, maximal en Z6. Sur la page introuvable,
l'aplat est tout à fait décollé. Ce décalage raconte quelque chose ; ce n'est
pas un effet à distribuer partout.

**3. Le vermillon touche le sol.** La semelle est vermillon en appui, papier
en l'air. L'ombre n'existe que si les deux pieds ont décollé. Aucune ligne ne
passe sous une figure posée : c'est son appui qui la fait tenir.

**4. Un pictogramme, un point.** Une masse d'encre et le même point, toujours
à la même taille sur la grille de 48. Le point ne touche jamais le dessin :
il garde au moins 2 unités de vide autour de lui, sinon, à l'encre, il se fond
dans la masse. Seule exception, `calculators`, où il sert d'axe à l'aiguille.
Les objets ont leur place dans cette
famille : c'est cette écriture commune qui les rattache au personnage. Les
commandes d'interface, fermer, chercher, flèches et réglages, prennent le même
trait, sans point (voir Les icônes). Le vermillon reste rare : `pictogram()`
(`src/components/domain/pictogram.tsx`) pose la classe `zn-picto`, et
`src/styles/components/picto.css` met le point à l'encre (`--accent:
currentColor`). Il ne passe au vermillon que dans l'élément sélectionné d'une
liste ou d'une navigation (`aria-current="page"`, `aria-pressed="true"`,
`aria-checked="true"`, `aria-selected="true"`, la porte active de la barre du
haut), qui porte déjà un autre signe que la couleur : fond d'encre, graisse,
cadre. Le menu mobile garde son propre marqueur de page courante, ses
pictogrammes restent à l'encre. Aucun pictogramme n'est aujourd'hui seul et
grand hors liste : si un cas se présente (48 px et plus), il pourra garder son
point vermillon en le décidant à cet endroit.

**5. Une figure par écran.** Le personnage occupe la place de l'accent. Sur
un écran qui en porte un, l'action principale passe en encre (fond `--ink-1`,
texte `--surface-page`, même forme). Un dessin remplace un autre dessin, il ne
s'ajoute pas parce qu'il reste de la place. Le duo est une seule illustration
composée, pas deux figures à disperser. Dans le code : tout usage d'un doodle
porte la classe `zn-figure` (états vides, 404, guides, emplacements
d'illustration, planche des zones, annotation), et une seule règle
`.zn-main:has(.zn-figure) .zn-btn[data-variant="default"]` de `picto.css`
fait le reste, sans réglage par page. Elle ne couvre que le contenu de
`<main>` : barre du haut, dialogues et toasts gardent leur bouton. L'écran
Aujourd'hui sans plan n'a aucune figure : ses trois choix portent les
pictogrammes plan, séances et semaines (56 px), il garde donc son bouton
vermillon.

**6. Les tailles font partie du dessin.** Une figure se montre à partir de
96 px de haut. Un pictogramme mesure de 20 à 96 px. Le petit calibre de
`CategoryIcon` est donc de 20 px, y compris dans les badges. Plus petit,
le point et les réserves ne se lisent plus assez bien.

## Les couleurs

| Variable | Rôle | Valeur dans l'app |
|---|---|---|
| `currentColor` | Trait, membres, masses | `--ink-1` |
| `--accent` | Corps, semelles, point | Accent vermillon déjà défini |
| `--doodle-paper` | Chaussures, bandeau, jour laissé par l'aplat | Surface sous la figure : `--surface-page` ou `--surface-card` |
| `--picto-paper` | Réserves de `tempo` et `prehab` | Même surface sous le pictogramme |

Le visage reste en `#171614` dans les deux thèmes : il est posé sur le
vermillon. Les réserves prennent la couleur du support, pas un blanc ajouté.
Vérifier le papier de la page et celui des cartes dans les deux thèmes.

Les figures des six zones gardent l'encre commune. La forme du corps, la pose
et le retard de l'aplat portent l'effort ; une teinte de zone sur le trait
casserait le personnage.

## Le placement

La figure accompagne le contenu sans le traverser. À côté, au-dessus ou en
dessous : jamais un filet, une bordure ou du texte par-dessus une semelle.
Une règle qui sépare deux sections reste à sa place, la figure s'en écarte.
L'ombre des poses en vol appartient au dessin ; elle ne devient pas une
ligne de sol permanente dans la page.

Les six zones partagent un cadre et une échelle. L'effort change la pose,
pas la taille du personnage d'une case à l'autre. Le cadre des nouveaux SVG
est voulu : **ne pas lancer `scripts/doodles/recut.mjs` sur ces fichiers**.

## La coquille court

La coquille de chargement reçoit une figure qui court sur place, seule.
Le cycle comporte **8 images en 640 ms**, soit 80 ms par image. L'animation
dit qu'une attente est réelle et qu'elle avance ; ailleurs, une course sans
raison deviendrait un ornement.

**Une exception, l'accueil.** Dans le graphique du plan (`HomeWeeks`), le Point court d'une barre à l'autre quand la personne choisit une semaine. Sa course a une raison et une fin : elle répond à un geste, va d'un endroit à un autre, puis il reprend une pose fixe. On peut aussi l'attraper et le lancer sur une semaine : il court dans le vide tant qu'on le tient, et jusqu'à ce qu'il retombe. Il ne court ni à l'arrivée sur la page, ni en boucle, ni en mouvement réduit, où il est déjà à sa place. La règle reste la même partout ailleurs.

**L'ouverture** se joue une fois, sans boucle, et un seul objet bouge du
début à la fin (`src/opening.ts`, planche Ouverture, en mouvement du canevas) :

1. Le Point court, seul au centre, sans logo.
2. Il fléchit et saute, toujours depuis un pied posé (images 1 et 5 du cycle).
3. Son trait s'efface et il ne reste que sa couleur. Pendant ce temps, le
   papier de la coquille s'efface aussi et l'app apparaît dessous, avec
   « zoned » sans son point.
4. Il se pose contre le « d », gonfle un peu, et le logo est complet.

Durées : au moins une foulée (640 ms), l'accroupi (120 ms), le vol (780 ms)
et le gonflement (200 ms), soit **1,74 s** quand l'app est prête à temps.
L'app répond aux clics dès le saut. Un chargement lent fait courir le Point
plus longtemps : il saute au premier pied posé qui suit l'arrivée de l'app.

La course est en CSS dans `index.html`, parce qu'elle commence avant le
bundle. Le saut est en JS : sa cible est l'encre du vrai point du wordmark
dans le header, mesurée une fois l'app affichée, donc l'atterrissage tient à
toute largeur et sur toute route (mesuré à 320, 390 et 1280 px : écart de
0,01 px). La trajectoire est celle de la planche, normalisée de 0 à 1 puis
rejouée vers cette cible. La pose en vol reprend l'image 4 du cycle, jambes
repliées. Tant que la coquille est là, le point du header est caché
(`:has(#loading-shell:not(.hidden))`), et il réapparaît dans l'image même où
le corps disparaît. `frames.test.ts` garde la somme, la foulée entière, les
pieds posés et la pose en vol.

Le SVG du cycle est recopié en dur dans `index.html`, avant le chargement de
React. `src/assets/doodles/frames.test.ts` vérifie cette copie et sa cadence.
Le cycle affiché dans l'app et celui de la coquille doivent rester identiques.

Sous `prefers-reduced-motion`, la figure reste sur la première pose, en appui,
puis l'app s'affiche, sans saut, avec son point. La coquille garde sa retenue
d'une foulée : réduire le mouvement ne retire pas l'ouverture.
Le réglage `openingAnimation` propose `system`, `always` et `never`. Seul
`never` supprime explicitement la retenue ; `always` autorise le cycle même
si le système réduit les animations, à la demande de la personne.

La préférence est lue avant le premier rendu dans `index.html`. L'exemption
au clamp de `motion.css` ne vise que `.rc-f` sous `[data-opening="always"]`.
Sans cette exemption, le cycle se figerait à l'arrivée du CSS. Le cycle reste
sans `animation-fill-mode` : un `forwards` risquerait de laisser toutes les
images invisibles après le clamp. Les autres mouvements suivent
`src/styles/design/motion.css`.

## Les générateurs

Les sources sont dans `scripts/doodles/` :

- `rig.mjs` construit le personnage, ses formes et ses couleurs.
- `poses.mjs` compose les poses des doodles.
- `run.mjs` produit les huit images du cycle de course.
- `pictos.mjs` produit les pictogrammes sur la grille de 48.
- `write.mjs` réécrit `src/assets/doodles/*.svg` et la copie du cycle dans
  `index.html` : `bun scripts/doodles/write.mjs`.

Les doodles vivent dans `src/assets/doodles/`, les pictogrammes dans
`src/assets/pictos/`. Les noms des pictogrammes suivent les clés de
`CATEGORY_ICONS` et `STRENGTH_CATEGORY_ICONS`, avec des tirets à la place des
soulignés. Cinq autres sont prévus pour la navigation : `today`, `sessions`,
`plan`, `calculators`, `learn`. Leur présence dans les assets ne demande pas
d'ajouter des icônes à la navigation.

## Les pictogrammes d'activité

Sept pictogrammes couvrent ce qui est hors catalogue : `run` (séance de course
générique), `cycling`, `commute`, `swimming`, `cross-training`, `yoga` et
`rest`. Le renforcement générique réutilise `runner-full-body`.
`ActivityIcon.tsx` (`ACTIVITY_ICONS`) tient l'unique table : disciplines, types
d'activité du plan et `other` du journal. Pour `run`, `cycling` et `yoga`, le
point est la tête du personnage. `commute` est une sacoche, le point en son
centre : le trajet boulot ne se fait pas forcément à vélo, et un vélo chargé se
confondait avec `cycling` à 20 px. `cross-training` met quatre branches autour
du point, `rest` couche le point sous son Z, `weeks` aligne sept jours dont le
point. Sous 20 px (rail et mois de Aujourd'hui, glyphes de matériel, bascule de
thème) ce sont les icônes, avec leur petit dessin (voir Les icônes).

`bun scripts/doodles/write.mjs` réécrit aussi `src/assets/pictos/`.

## Les pictogrammes de concept

Douze pictogrammes disent un contenu ou une idée, pas une commande :
`finish` (jour de course, un drapeau), `glossary` (un A. qui reprend le logo),
`science` (une fiole), `mind` (une tête, ex-Brain), `tip` (conseil), `caffeine`,
`water`, `food`, `goal` (une cible et sa flèche), `effort` (un éclair), `watch`
et `suggest` (une bulle : l'étincelle évoquait trop l'IA).
Ils sont réunis dans `ConceptIcon.ts`, avec les réemplois `ArticleIcon`
(`learn`), `CalculatorIcon` (`calculators`) et `TrailIcon` (`trail`).
Même contrat que les icônes (`IconProps`). Depuis que les icônes ont repris
ces pictogrammes, quatorze d'entre eux sont l'icône elle-même (`FinishIcon` est
`Flag`, `TipIcon` est `Lightbulb`...) : même dessin à partir de 20 px, et en
dessous son petit dessin, sans point. `suggest` reste un pictogramme seul.

Branchés là où la boîte fait 20 px ou plus : pastilles et cartes de la
nutrition (le CSS passe de 15-18 px à 20 px), bande de liens de la nutrition,
drapeau du jour de course (calendrier, semaine, liste du plan), `TipCard`,
contenus liés, `ScienceSection`, état vide du profil.
Dans `ScienceSection`, les zones sollicitées prennent l'éclair et les
adaptations attendues la cible. La bulle ne sert qu'à une vraie suggestion :
elle n'en a pas encore, pas plus que `watch`.

Les douze ont été relus par la direction artistique (planche Avant, après du
canevas), avec la règle des 2 unités de vide autour du point.

## Les icônes

Plus aucune icône Material : les 104 icônes de `src/components/icons/` sont
dessinées au trait du Point sur la grille de 48 (planche Icônes redessinées du
canevas). `scripts/generate-icons.ts` les génère depuis `src/assets/icons/` :

- les **commandes** (50 : flèches, chevrons, fermer, chercher, réglages...)
  n'ont pas de point et gardent un seul dessin à toutes les tailles ;
- les **notions** (31) et les **reprises** d'un pictogramme (23, `Flag` est
  `finish`) ont leur point à partir de 20 px et un petit dessin sans point en
  dessous (`<Nom>.small.svg`). Les deux sont dans le SVG, et `picto.css`
  choisit par une requête de conteneur sur la taille réellement dessinée, que
  la taille vienne de la prop `size` ou du CSS. Sans requêtes de conteneur, le
  grand dessin reste, jamais les deux ;
- le cœur des favoris a sa variante pleine (`Heart.filled.svg`). Une icône
  sans variante pleine refuse `filled` au typage.

L'étincelle a disparu, elle disait trop de choses et évoquait l'IA :
`Generate` (générer un plan ou une semaine, utiliser un plan tout prêt), `New`
(nouveautés), `Gift` (gratuit), `Women` (thème Coureuses), et `Leaf` (plus
facile, curcumine), `TrendingUp` (bénéfices), `Dices` (surprise),
`ClipboardCheck` (plans prêts) pour le reste. `Protein` dit les protéines,
`Activity` garde le gros volume. `Track` remplace le cercle de la piste requise.
Les logos GitHub, Strava et Ko-fi restent des marques (`brand.tsx`).

## Les scènes s'animent au clic

On clique volontiers sur le Point : chacune des douze scènes joue une courte
animation, de 1,7 à 3 s, puis reprend sa pose (planche Les douze scènes du
canevas). Chaque animation est une fonction du temps, `draw(t)`, écrite avec
le gréement dans `scripts/doodles/motion.mjs` ; elle part de la pose fixe et y
revient, au pixel près, si bien que rien ne saute.

`pointScene()` (`src/components/domain/PointScene.tsx`) remplace l'import
`?react` : même rendu serveur, la pose fixe, et le module d'animation n'est
chargé qu'au premier clic. Un second clic pendant l'animation la rejoue une
fois, sans la couper. Rien ne bouge sous `prefers-reduced-motion`. Pas de
bouton ni d'arrêt de tabulation : c'est un plaisir de pointeur, la page ne
perd rien sans. Les cartes de partage gardent la pose, ce sont des images.

`src/assets/doodles/motion.test.ts` garde une animation par scène, sa durée,
son cadre et chaque image.

## Regarder avant de corriger

Une coordonnée juste ne garantit pas une pose lisible. Générer le dessin,
le rendre à sa taille réelle, puis regarder ce qui se passe. Pour une figure,
vérifier aussi le minimum de 96 px de haut ; pour un pictogramme, 20 px et
96 px. Regarder sur papier et sur encre, dans la page et dans une carte.

Nommer le défaut concrètement avant de toucher au tracé : une réserve qui se
ferme, un appui qui flotte, un point qui change de taille. Corriger cette
seule chose, rendre de nouveau. Pour le cycle, regarder les huit images et
l'animation à sa cadence réelle : une planche seule ne montre pas une jambe
qui recule dans le temps.

Le caractère prime sur l'exactitude anatomique. Une pose approuvée ne se
corrige pas pour la rendre plus sportive. Les générateurs servent à prolonger
la famille, pas à effacer ce qui lui donne sa présence.

## Les composants

`IllustrationSlot` reçoit l'œuvre par `art`, un SVG importé avec `?react`.
L'œuvre remplace le brief, son contour en tirets et sa trame. Le brief reste
le repli des emplacements non pourvus ; `role="img"` et le nom accessible
`label` restent présents dans les deux cas. Le `viewBox` fournit le ratio :
dimensionner le slot sans enfermer le dessin dans une boîte qui le déforme
ou fait flotter son appui.

`EmptyState` choisit une figure selon l'état : `sleep` pour ce qui n'est pas
commencé, `wonder` pour une recherche vide ou une panne. La prop `art` permet
un choix contextuel. Le dessin remplace le glyphe et garde sa propre place,
avec les mots dessous sur téléphone ou à côté sur écran large.

## Le logo reste le mot

Le personnage vient du point du logo, il ne remplace pas le mot `zoned.`.
Dans la page, `Wordmark.tsx` garde le mot en texte. Les SVG servent là où le
CSS n'arrive pas : favicon, cartes de partage, images Open Graph et bannière
du README. `scripts/generate-wordmark.mjs` les produit ; `--check` vérifie
qu'ils suivent toujours le mot.

Le favicon est le monogramme `z.`, lisible à 16 px. L'icône d'app est un dessin
à part : le même signe en papier sur un carré d'encre à fond perdu, sans
arrondi ni transparence. Le système pose son propre masque. La variante
maskable garde le signe entier dans sa zone sûre ; ce calcul appartient au
générateur, pas à une correction à l'œil sur un PNG.
