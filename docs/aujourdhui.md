# Aujourd'hui : la composition du cockpit

Ce document fixe ce que `/today` suit, pourquoi, et ce qui reste à faire pour
qu'un plan, des semaines et le cockpit vivent des mêmes données. Lire avant de
toucher `src/lib/todayComposition.ts`, `src/lib/cockpit.ts` ou
`src/pages/TodayPage.tsx`.

## Le problème d'origine

Le cockpit reprenait UN plan, choisi par une règle d'une phrase : le plan dans
lequel on est aujourd'hui, le plus récent à égalité. Une semaine seule
(`config.isSingleWeek`, cf. `lib/weekToPlan.ts`) est stockée comme un plan
d'une semaine sans `startDate`, donc datée sur sa semaine de création, donc en
cours, donc la plus récente. Composer une semaine de renforcement pendant un
plan marathon faisait disparaître le marathon de l'écran du matin.

Le symptôme était un bug. La cause était un modèle : le cockpit ne savait
suivre qu'une chose à la fois, alors que l'entraînement réel en empile deux ou
trois, un plan qui court, une semaine de renforcement à côté, une semaine de
décharge posée par-dessus.

## Le modèle

**Le cockpit ne suit pas un plan, il suit une composition** : des couches
posées sur le calendrier, que l'on allume et que l'on éteint.

Le vocabulaire à l'écran, depuis le 20 septembre 2026 : un plan est **suivi**,
une semaine est **suivie sur** une semaine du calendrier, et une semaine
**s'ajoute au plan**. Ni couche, ni pose, ni fusion ne sont écrits à l'écran ;
ce sont les mots du code, et de ce document.

```ts
interface TodayLayer {
  id: string;        // TrainingPlan.id, plan ou semaine seule
  enabled: boolean;  // éteinte, la couche reste écrite mais ne se voit plus
  anchor?: string;   // semaines seules : le LUNDI (YYYY-MM-DD) où elle est posée
}
interface TodayComposition { version: 1; layers: TodayLayer[] }
```

Clé `zoned-today`, à part de `zoned-plans` : la composition est une vue SUR
les plans, elle n'en modifie aucun. Elle est dans la sauvegarde (`lib/backup.ts`).

Deux objets, deux façons d'entrer dans le cockpit :

- **un plan est daté par lui-même** (`startDate`, sinon `createdAt`). Il est
  suivi tant qu'on ne l'éteint pas, aucune couche à écrire ;
- **une semaine seule est un gabarit**, sans date. Elle entre dans le cockpit
  quand on la **pose** sur une semaine du calendrier (`anchor`). Depuis le
  20 septembre 2026, **la création pose** : une semaine composée, tirée du
  catalogue ou ajoutée depuis le cockpit est posée à sa naissance, sur le
  lundi demandé ou sur celui de la semaine en cours. La pose reste une
  propriété de la composition, jamais de la semaine, et la même semaine se
  repose ailleurs depuis son badge Cockpit ou depuis la grille du mois.

### La règle de résolution (`resolveTodaySources`)

Trois lignes, et quelqu'un doit pouvoir la prédire :

1. Un plan est suivi tant qu'on ne l'éteint pas.
2. Une semaine seule est suivie quand on l'a posée, sur son lundi de pose.
3. Une semaine seule **sans couche** ne se montre que lorsqu'aucun plan
   n'est en cours aujourd'hui, même éteint, sur sa semaine de création.
   Éteindre un plan en cours ne réveille donc pas les semaines. Un plan
   terminé ou à venir les laisse se montrer, tout comme supprimer le seul plan.

La ligne 3 est la compatibilité des semaines créées avant que la création ne
pose : elles n'ont pas de couche. Une semaine créée aujourd'hui en a toujours
une, donc la ligne 2 suffit à la prédire : elle est dans le cockpit, cette
semaine, à côté du plan s'il y en a un.

### Avant le premier jour (`upcomingWeek`)

Une source à venir n'est pas un écran vide : `TodayUpcoming` montre la semaine
de sa première séance, un jour à la fois, et pour un plan le volume de chaque
semaine jusqu'à la course. Le compte à rebours vise la première séance, pas le
lundi. Un plan sans une seule séance garde l'ancienne phrase.

Une source en cours ne retient l'écran que si sa semaine porte au moins une
séance. Une semaine posée encore vide sur la semaine courante laissait le
cockpit dire repos toute la semaine d'avant le départ, et cachait le plan
qui commence lundi : elle passe désormais derrière lui. Sans rien à venir, une
semaine en cours sans séance reste un repos, comme avant.

### Ce que le cockpit rend (`pickTodayFocus`)

- `sources` : **toutes** les sources suivies, primaire en tête, puis les
  autres en cours, puis celles qui ne le sont pas aujourd'hui (posées plus
  loin, à venir). La grille du mois, les bilans et le menu d'ajout les
  parcourent toutes : une semaine posée dans trois semaines se voit dans le
  mois.
- `active` : les sources **en cours** aujourd'hui, primaire en tête. C'est ce
  que la bande empile et ce que la ligne des sources nomme.
- `plan` : le **primaire**, le premier de `sources`. Il donne la ligne de
  position (semaine 6 / 16 · J-70) et le chemin du lien. Une semaine posée
  n'est primaire que sans plan en cours.
- `week[7]` et `weekRefs[7]` : la semaine calendaire en cours, chaque case
  étant la concaténation, primaire en tête, de ce que chaque source y porte.
- Chaque séance est adressée par une **`SessionRef`** `{ planId, weekNumber,
  index }`. C'est la seule adresse qu'ait une séance (`updateSessionCompletion`
  n'en connaît pas d'autre), et sans le `planId` clore la séance de
  renforcement écrirait dans le plan marathon.
- `planDay(focus, date)`, `focusSessionsBetween(focus, from, to)` et
  `monthBounds(focus)` lisent toutes les sources, chacune depuis SON lundi.

Toutes les sources partagent le calendrier : `getPlanMonday` normalise au
lundi, une semaine posée l'est sur un lundi. Une semaine du cockpit est donc
toujours une semaine calendaire, et `calendarWeekRange` suffit pour les bilans.

## Ce qui est fait

- `src/lib/todayComposition.ts` : le modèle, la lecture tolérante du stockage,
  les gestes (`placeWeek`, `setLayerEnabled`, `removeLayer`,
  `pruneComposition`), la règle de résolution. Testé.
- `src/lib/cockpit.ts` : plusieurs sources, `SessionRef`, bornes en union.
  Testé, y compris le scénario du bug.
- `src/hooks/useTodayComposition.ts` : lecture, écriture, nettoyage des
  couches orphelines une fois les plans chargés.
- `src/components/domain/TodayComposePanel.tsx` : la feuille **Ce que je
  suis** (voir plus bas). Un interrupteur par plan (en cours ou à venir) et par semaine.
  Allumer une semaine la pose sur la semaine **regardée** dans le cockpit, pas
  forcément celle qu'on vit : depuis la grille du mois, on pose une semaine de
  décharge trois semaines plus loin sans quitter l'écran. Les interrupteurs
  disent l'état réel rendu par `resolveTodaySources`, pas ce que la
  composition a écrit.
- `src/pages/TodayPage.tsx` : la journée réunit les sources, la clôture
  passe par la `SessionRef`, la ligne de position reste celle du primaire et
  les autres sources se listent sous elle. Bilan de la semaine et du mois
  sur toutes les sources.
- `/weeks/new` crée la semaine et l'ouvre, sans écran de choix : les trois
  portes (à la main, générer, catalogue) créaient la même semaine vide, et
  le catalogue est un lien de l'état vide de la liste. Il reçoit
  `state.placeOn` (un lundi) depuis la feuille et pose la semaine dessus ;
  sans lui, sur le lundi de la semaine en cours. Le détail d'une semaine du
  catalogue fait de même.
- `src/pages/ActivitiesPage.tsx` : le bilan lit la même composition.
- **Poser depuis la semaine elle-même** : `WeekViewPage` porte un troisième
  badge, Cockpit, à côté de la catégorie et du budget (cette semaine, la
  prochaine, retirer). Poser ailleurs se fait depuis la grille du mois de
  `/today`. `WeeksListPage` dit où chaque semaine est posée.
- **Écrire depuis le cockpit vers une source** : Ajouter à ce jour ouvre la
  feuille `TodayAddSheet` ; Une séance à faire demande Dans quoi ? et nomme
  la source (chaque plan ou semaine couvrant ce jour, plus Une nouvelle
  semaine, posée ici), puis le
  sélecteur de séance du plan (`PlanWorkoutPanel`, en feuille). La séance
  est composée par `sessionFromWorkout` ou `makeActivitySession`, exactement
  comme depuis la page de la semaine, et posée par `pushSessionToPlan`. La
  semaine neuve est nommée par son lundi et posée à sa naissance.
- **Ajouter une semaine au plan** (le geste s'appelait Fusionner) : depuis la
  feuille Ce que je suis, depuis la page de la semaine (badge
  Ajouter au plan · semaine N, quand elle est suivie sur une semaine d'un
  plan) et depuis la page du plan (Ajouter une semaine ici, sur la semaine
  regardée, une des miennes ou une du catalogue, `AddWeekToPlanSheet`).
  `mergeSessionsIntoPlanWeek` fait le travail, `mergeWeekIntoPlan` n'en est
  qu'un cas ; `planWeekAt` dit quel plan et quelle semaine couvrent un lundi.
  Depuis Composer, une semaine posée
  sur une semaine d'un plan en cours ou à venir propose Fusionner dans
  {plan}, semaine N, puis demande en toutes lettres ajouter ou remplacer.
  `mergeWeekIntoPlan` (`lib/planStorage.ts`) copie ce qui décrit la séance,
  laisse ce qui a été vécu et le verrou, et s'écrit sous `withUndoSnapshot`
  (`kind: "merge_week"`), donc se défait depuis la page du plan. La couche
  est retirée : fusionnée, la semaine est DANS le plan. La semaine seule,
  elle, n'est pas touchée, c'est un gabarit.
- **La page du plan lit la composition** : sous le kicker, une ligne mono
  liste les semaines posées sur ce plan et sur quelle semaine à lui, avec
  un lien chacune. Lecture seule.
- **Adapter mon plan** ouvre la même feuille que la page du plan (`AdaptPlanSheet`), sur le plan suivi, sans quitter le cockpit. Voir `docs/plan-page.md`.
- **Les conflits** : `weekConflicts` (`lib/cockpit.ts`) signale les jours où
  deux sources posent chacune une séance clé. Deux séances le même jour ne
  sont pas un conflit, c'est le cas nominal ; deux séances clés le sont,
  parce qu'aucune des deux sources ne sait que l'autre existe. Une ligne
  mono à l'accent sous les sources, par jour. Le cockpit le dit, il ne
  tranche pas. Le dépassement de charge n'est pas signalé ici : l'audit du
  plan le voit déjà, semaines posées comprises.
- **L'audit compte ce qui est posé à côté** : les séances des semaines posées
  sont ajoutées à une copie du plan, et seuls les constats que cette copie
  fait apparaître en plus sont gardés, sans correctif (`fixable: false`,
  pas d'index), parce qu'un correctif s'adresse par index dans le plan réel
  et que ces séances-là n'y sont pas.

- **Les anneaux de la semaine** (`lib/weekRings.ts`, `WeekRings`) : en vue
  Semaine, en fin de colonne de la liste des jours, Endurance Z1-Z2, Qualité
  Z3+ (la frontière du 80/20) et Renfo, fait contre prévu de la semaine calendaire en cours. Repliés
  en bande sous 900 px, carte ouverte au-delà. Le hors plan n'y entre pas, il
  a sa ligne dessous. Le bilan du dimanche (`WeekReviewPanel`) n'a pas bougé,
  mais sa barre de volume fait désormais doublon avec le total des anneaux.
  Voir `docs/anneaux.md`.

## Ce qui reste

### 1. Répéter une semaine

`anchor` pose une semaine une fois. Une semaine de renforcement que l'on veut
**chaque** semaine demanderait `repeat: true`. Ce n'est pas fait, et pas par
oubli : la clôture s'adresse par `(plan, semaine 1, index)`, donc marquer
faite la séance du lundi la marquerait faite pour toutes les répétitions. Il
faut d'abord soit un journal de clôture par date, soit matérialiser la
répétition en copies. Le journal par date est la bonne voie (il sert aussi
au point 3) ; en attendant, reposer la semaine chaque lundi est un geste
d'un tap, depuis Composer ou depuis le badge de la semaine.

## Ce qu'il ne faut pas refaire

- Ne pas remettre un sélecteur de plan à l'arrivée du cockpit. La règle de
  résolution répond sans question, et Composer est à un tap.
- Ne pas dater les semaines seules dans `zoned-plans`. Une semaine est un
  gabarit, sa date est une propriété de la pose, pas de la semaine.
- Ne pas faire écrire le cockpit dans une source sans nommer la source.

## Le rail et le héros

Une journée à plusieurs séances était une **pile** sur téléphone (les séances
l'une sous l'autre, séparées par un filet) et des **onglets texte** sur
bureau : deux modèles pour la même chose, et aucun ne montrait la journée d'un
coup d'oeil. Les deux disparaissent au profit d'un seul composant, à toutes
les largeurs :

- **le rail** (`SessionRail`) : un onglet par séance, large comme sa durée
  estimée (44 px au moins, une cible au doigt), qui porte le profil de la
  séance (`ZoneBar`, le même dessin que le héros, en 16 px) et, dessous, sa
  famille et sa durée. Il choisit ET résume. L'état se lit à la forme : faite,
  un fond plein (le papier enfoncé, pas l'encre : une journée bouclée en
  aplats noirs devenait la chose la plus lourde de l'écran) et une coche ;
  sautée, la hachure ; prévue, le contour seul. La sélection est un cadre
  épais, un seul élément, qui glisse d'un onglet à l'autre. Au-dessus, le
  kicker compte la journée, `DEUX SÉANCES POUR 1 H 31`, puis
  `JOURNÉE BOUCLÉE EN 1 H 31` quand tout est clos ;
- **le héros** : la séance choisie, rendue par `CockpitSession` comme avant.
  Une seule est montée. Sans choix, c'est la première qui reste à faire,
  sinon la dernière. Sur une séance close, Voir le détail passe au contour :
  une seule chose orange à l'écran, celle qui reste à faire.

Une journée à une seule séance n'a pas de rail : le héros seul, l'écran
d'avant. Sur bureau, la rangée d'onglets réservée (invisible) au-dessus de la
séance a disparu avec les onglets : le héros d'un jour simple remonte de
60 px.

Clore une séance du jour regardé, quand il en reste une à faire, fait passer
le héros à elle après le tampon (700 ms). Jamais sur une réouverture. Les
règles pures sont dans `src/lib/cockpitRail.ts`, testées.

## Sans plan

Quand rien n'est suivi (`focus.state === "none"`), la réponse est
`TodayEmpty` : Par quoi tu commences ?, trois choix en groupe radio (course,
sortie du jour, semaine à composer) avec les dessins des portes, un aperçu de
semaine annoncé comme exemple, et un seul bouton vermillon dont le texte et la
destination suivent le choix. La course est cochée d'office. Les barres sont
en pointillé, glissent au changement de choix seulement, et la sortie du jour
pose sa barre unique sur le jour réel (`src/lib/todayEmpty.ts`, testé). Dès
900 px, les trois cartes sont de front et un panneau pleine largeur porte la
phrase et le bouton à gauche, la semaine à droite.

La figure de fermeture et la ligne réservée sous la date ne sont pas montées
dans cet état. Ce que je suis, les activités du jour, le journal et
le bilan du dimanche restent dessous. Rien n'est mémorisé : le choix repart de
la course à chaque visite.

## Le cockpit lisible (#238)

Avec un plan en cours et une semaine suivie en même temps, la page ne disait
ni la date ni la durée de chaque jour, nommait Séance une activité libre, et
cachait ce qui était suivi derrière deux lignes PLAN et AUSSI.

- **La bande des jours** (téléphone) : chaque jour porte sa lettre, son
  numéro et sa durée (`2h15`, `repos`). Le jour choisi est en encre
  inversée ; le total flottant et le trait sous la lettre ont disparu.
  La date et le sélecteur Semaine / Mois partagent une ligne.
- **Le héros** : le kicker met le jour à gauche et la source à droite. Une
  activité libre (`__activity_*`) prend le nom de son sport, Séance libre de
  45 min, Sans contenu prévu et un lien vers la bibliothèque filtrée sur ce
  sport, sans profil réservé.
- **Les gestes** : Voir le détail et Clôturer côte à côte, puis Ajouter à ce
  jour, la même feuille dans l'état à venir. Les trois façons d'ajouter
  (séance à faire, activité déjà faite, séance au hasard) y sont nommées une
  fois.
- **La carte Ce que je suis** remplace PLAN et AUSSI : les sources en cours,
  puis le trou s'il y en a un (Rien de prévu jusqu'au 13 déc.), puis la
  source à venir, et Modifier ce que je suis.
- **La feuille Ce que je suis** : une bande des prochaines semaines dessinée
  comme la bande des jours, un bloc par source suivie (plein pour un plan,
  contour pour une semaine), un tiret quand rien n'est suivi, une semaine
  rangée dans le mois de son jeudi. Elle se redessine quand on allume ou
  éteint une source. Une phrase dit le cumul et la fin de ce qui est suivi.
  Les sources suivies sont des cartes (avancement d'un plan en cellules),
  les disponibles une liste avec leur chevauchement en semaines. Le calcul
  est dans `src/lib/todayComposeTimeline.ts`, testé.

**Pas de point médian pour coller des libellés.** Une ligne comme
`36 min · ~6 km` ou `semaine 4 / 9 · J-72` se lit comme un relevé, pas
comme une phrase. Sur cette page, des mesures côte à côte sont séparées par
l'écart (`Facts`, `.zn-facts`), et le reste s'écrit en phrase courte
(Semaine 4 sur 9, course le 13 févr.). Pas d'abréviation télégraphique non
plus (`sem.`, `J-72`, `×2`).

## Le mouvement

`src/styles/design/motion.css` fixe la règle, et le cockpit est le premier
écran à se servir de sa troisième clause : le mouvement dit d'où vient une
chose, qu'une attente est réelle, ou qu'un geste a porté. **On anime ce qui
change, jamais ce qui est** : rien ne bouge au chargement de la page, seul ce
que la personne vient de faire bouge, et une seule fois.

La garde tient en une ligne de code. Clore une séance appelle `reload()`, qui
remplace tout le tableau des plans : un rendu ne sait donc pas, à lui seul,
qu'une séance VIENT d'être faite, il sait seulement qu'elle l'est. Une
animation lue sur le statut se rejouerait à chaque visite. Le cockpit garde
le statut précédent de chaque séance du jour et ne réagit qu'au passage d'un
statut ouvert à un statut clos (`closuresBetween`, `lib/cockpitRail.ts`). Une
réouverture, un rechargement, un premier rendu ne déclenchent rien.

La clôture se propage de la séance vers la semaine : le tampon sur le bouton
à 0 (l'encre depuis le centre, puis la coche, 600 ms en tout), l'onglet du
rail à 120 ms, le bloc du jour dans la bande et l'arc des anneaux à 240 ms.
Changer de séance ou de jour fait partir le contenu du héros de 12 px dans le
sens du geste, vers la gauche quand on avance (transition de vue nommée
`zn-cockpit-hero`, bascule nette là où l'API manque). Tout passe par les
jetons de `motion.css`, donc tout tombe à 1 ms sous `prefers-reduced-motion`.
Le rond du jour choisi dans la bande n'est pas devenu un élément unique qui
glisse : sur la figure, la marque est le filet sous la lettre, et en liste
le fond de la ligne ; les deux sont portés par le bouton radio lui-même, et
les sortir casserait la sémantique du groupe pour un gain mince.

