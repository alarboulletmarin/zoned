# L'accueil

Ce document fixe ce que montre `/`, pourquoi, et d'où viennent ses chiffres. Lire avant de toucher `src/pages/HomePage.tsx`, `src/components/domain/home/`, `src/lib/homePlan.ts`, `src/lib/homePlanBuild.ts`, `src/hooks/useHomePlan.ts`, `src/data/home-snapshot.json` ou `src/styles/components/home*.css`.

La référence visuelle est `docs/design/home.reference.html`. C'est une maquette à lire, pas du code à copier. Les écarts voulus sont listés à la fin.

L'accueil est la page de la personne qui découvre l'app. Celle qui l'utilise déjà a `/today` : rien ici ne lit ses plans ni ses semaines.

## Les décisions

1. **Le titre compose le plan.** « Je prépare un 10 km dans 12 semaines et je cours 3 fois par semaine » : les trois groupes soulignés se changent, et tout l'écran répond. La page montrait des portes vers les outils ; elle montre maintenant ce que l'app fabrique.
2. **Un vrai plan, celui du générateur.** Le graphique, les titres de séance et les distances sortent de `generatePlan`, avec la configuration que le parcours `/plan/new` aurait construite pour les mêmes réponses (un test compare les deux). Le niveau est intermédiaire, et la note sous les séances le dit.
3. **Une date, relative puis exacte.** La phrase dit « dans 12 semaines » tant que personne n'a choisi de jour, puis « le 30 mai ». Le nombre de semaines relatif monte au minimum de la distance (14 pour un marathon). Une date choisie ne change jamais toute seule : trop proche, elle reste écrite, la page dit combien de semaines il faut à la place du texte sous le titre, et le plan affiché ne bouge pas.
4. **Débuter n'est pas une distance.** « Mes 30 premières minutes » remplace la date et le nombre de sorties par la durée du plan prêt De zéro à 30 minutes, et « Commencer ce plan » y mène.
5. **Les séances sont des `WorkoutCard`.** Même carte que partout ailleurs, avec le jour et la distance au-dessus. Le jour de course est le `RaceDay` de la page plan. Ses kilomètres ne sont pas dans le total de la semaine, donc la ligne dit « 10 km avant la course ».
6. **Une séance tout de suite.** « Et aujourd'hui, je cours quoi ? » reprend la page de tirage (`DrawResultCard`). Le tirage ne propose que des séances de course, de niveau débutant ou intermédiaire, sans les étapes de programme qui ne veulent rien dire seules (`isWelcomingPick`), et jamais deux fois de suite la même.
7. **Quatre questions, pas plus.** Celles qu'on se pose avant de commencer. Le JSON-LD `FAQPage` est construit avec les mêmes textes.

## L'instantané

Aucun plan n'est généré au chargement. `src/data/home-snapshot.json` contient le plan de départ, ses séances, la première séance tirée, le nombre de séances par famille et la frise du débutant. C'est aussi ce que dit le HTML prérendu.

`bun run generate:home` l'écrit à partir du vrai générateur et du vrai catalogue. `scripts/generate-home-snapshot.test.ts` le recalcule pour plusieurs dates et échoue s'il ne correspond plus : une séance ajoutée ou un changement du générateur demandent de le relancer. Ne jamais le modifier à la main.

Le générateur et le catalogue se chargent à la première réponse changée (`useHomePlan`, sur le `useLivePlan` du parcours de création). Pendant le calcul et après un échec, l'ancien plan reste à l'écran ; l'échec est dit.

## Les liens vers le créateur

| Lien | Effet |
|---|---|
| `/plan/new?distance=10K&date=2027-05-30&days=3` | ouvre l'écran « Toi et ta semaine », les réponses déjà données |
| `/plan/new?prebuilt=zero-a-30-minutes` | ouvre l'aperçu du plan prêt du débutant : sa durée est fixée, il n'y a rien à demander avant |

`distance` est un `RaceDistance`, `date` un jour `AAAA-MM-JJ`, `days` un nombre de sorties proposé par le parcours. Ils sont lus une fois, puis retirés de l'URL (`src/pages/plan-create/linkParams.ts`). Une valeur fausse est ignorée et sa question reste à poser ; une date trop proche mène à l'écran de la date. Un lien n'efface pas un brouillon : le bandeau le propose sur chaque écran, jusqu'à la première réponse donnée.

## Ce qui bouge

Seuls le Point et la hauteur des barres bougent, et seulement quand on choisit une semaine ou une réponse. Rien ne bouge à l'arrivée. En mouvement réduit, tout est en place d'un coup. L'exception est écrite dans `docs/doodles.md`.

**On peut attraper le Point**, à la souris ou au doigt, et le poser ou le lancer sur une semaine (`usePointThrow`). Il suit la main, la barre visée fonce, et au lâcher il garde son élan, retombe, et la première barre touchée est la semaine choisie (`src/lib/pointFlight.ts`). Les bords du graphique le renvoient, on peut le rattraper en vol, et un geste interrompu le ramène à sa semaine. En mouvement réduit il suit la main, puis il est posé sans vol. La semaine ne change qu'à l'atterrissage : la liste des séances ne défile pas sous la main. Seule son encre s'attrape : autour, les barres répondent, et un clic sur lui choisit la barre qu'il cache. Le geste n'a pas d'équivalent à apprendre au clavier : les barres et les flèches font déjà la même chose.

**Changer une réponse ne décale rien.** Un décalage qui suit un clic ne compte pas dans le CLS, donc Lighthouse ne le voit pas : il se mesure à la main.

- Les coupes du titre sont écrites dans la traduction (`<l>` une ligne de téléphone, `<r>` une ligne à partir de 768 px), et les deux phrases d'une langue en ont autant : 4 et 2 en français, 5 et 3 ailleurs. La taille suit la ligne la plus longue possible (`--longest`, `home-sentence.css`). Une nouvelle langue ou une réponse plus longue demande de la remesurer.
- Le message « Trop proche » et celui d'un échec prennent la case du texte sous le titre, qui garde sa place. Un message d'échec, plus long, peut encore ajouter une ligne ou deux.
- La carte tirée garde sa hauteur sur téléphone, à partir de 360 px, et elle seule entre : une transition de vue repeindrait toute la page.

## Ce qui reste au retour

Ouvrir une séance puis revenir ne remet rien à zéro : la phrase, son plan, la semaine choisie et la séance tirée sont gardés en mémoire (`useKeptState`). Un rechargement repart de l'instantané, le seul état que le HTML prérendu connaît.

## Les largeurs

| Fenêtre | Séances | Familles | Phases | Fin de page |
|---|---|---|---|---|
| jusqu'à 640 px | 1 colonne | 2 colonnes | toutes, sur une ligne, en 10 px (9 px en allemand et en espagnol) | questions, puis chiffre et duo |
| 641 à 1023 px | 2 colonnes, la dernière pleine largeur si leur nombre est impair | 2 colonnes | toutes | questions, puis chiffre et duo |
| à partir de 1024 px | autant que de séances jusqu'à 4, sinon 3 | 4 colonnes | toutes | chiffre et duo à gauche, questions à droite |

Tout est en CSS, pour que le HTML prérendu soit déjà juste à chaque largeur (voir la règle d'hydratation dans `CLAUDE.md`). Les bandes peignent jusqu'aux bords de la fenêtre avec `border-image`, qui ne compte pas dans la mise en page : elles ne créent aucun défilement.

## Accessibilité

Le texte du `h1` est la phrase seule : les options n'existent qu'une fois la liste ouverte. Chaque trou est un bouton nommé (« Mon objectif, un 10 km »). Le graphique est un groupe de boutons nommés (« Semaine 6, 28,5 km »), et un changement de semaine est annoncé poliment. Précédent et suivant font 44 px.

## Écarts avec la maquette

- « Semaine 1 » dans la frise du débutant, et non « S1 » : le dépôt n'abrège pas.
- « 25 à 30 min sans marcher » la semaine 10 : ce que disent les séances du plan, la maquette écrivait 20 à 30.
- Le Point est déjà sur la semaine choisie à l'arrivée : `motion.css` ne joue rien au chargement.
- Le titre fait toujours quatre lignes sur téléphone et deux au-delà (cinq et trois dans les autres langues, dont les mots sont plus longs), et il est un peu plus petit que sur la maquette : voir « Ce qui bouge ».
- Sous 420 px, le chevron d'une famille est à côté du nombre de séances et non centré : « Wettkampftempo » a besoin de toute la largeur.
