# La page de séance

Ce document fixe ce que montre la page d'une séance de course
(`/workout/:id`), pourquoi, et comment Ajouter à… la relie au reste de
l'app. Lire avant de toucher `src/pages/WorkoutDetailPage.tsx`, les
composants de `src/components/domain/session/`, `src/lib/sessionFacts.ts`
ou `src/lib/addToSchedule.ts`.

Le dessin de référence est `docs/design/seance.reference.html`, le composant
d'un canevas Claude Design (séance MIX-010) : il donne la structure, les
états et les proportions, pas le code, qui est en styles inline et en
couleurs en dur là où Zoned a ses tokens et ses feuilles `zn-`. Sa bande de
chiffres, sa barre d'intensité et ses deux colonnes sont remplacées depuis
l'issue #210 (la séance d'abord) ; il reste la référence pour les puces, les
crochets de répétition et Ajouter à….

La page de renforcement (même route, `StrengthWorkoutDetail`) n'est pas
concernée, hormis les marques encre des conseils qu'elle partage.

## Ce qui n'allait pas

1. Le vermillon était partout (l'identifiant, Exporter, Je ne connais pas ma
   VMA, Voir mes allures, les tirets des conseils, les croix des erreurs, la
   séance suggérée). Il ne signalait plus rien.
2. `Z5 VO2max` en tête de MIX-010, qui passe 22 min 30 en Z1 et 1 min 30 en
   Z5 : `getDominantZone` rendait la zone maximale.
3. Cinq étiquettes empilées dans l'en-tête, en quatre styles, et l'objectif
   Mixte qui répétait la catégorie.
4. La durée écrite quatre fois, et la répartition en troisième
   représentation du profil et des blocs.
5. Trois formats de durée (`37min`, `22min30`, `2 h 05`).
6. Sur bureau, trois cartes de phases de hauteurs inégales, et des
   étiquettes de zone longues qui débordaient.
7. Un glossaire sans rapport, en anglais (FTP, CV, Threshold, Over-unders
   pour MIX-010).
8. Une seule séance suggérée.

Puis (#210) : environ 3 300 px de haut sur un téléphone pour un 30/30,
l'intensité racontée trois fois (barre, profil, répartition), et la séance
elle-même perdue au milieu.

## Les choix

### La durée du plan, jusque dans les étapes

Ouverte depuis un plan, la page ne montre pas le gabarit mais la séance que le
plan prescrit (`lib/planSessionWorkout.ts`) : le continu du corps de séance
prend l'écart de durée, puis l'échauffement et le retour au calme ; une
répétition n'est jamais raccourcie, c'est leur nombre qui change. Le profil,
la liste, le texte, le pic, la répartition et les exports lisent cette
séance-là, et le cockpit, le plan et son PDF aussi.

### Un seul vermillon par écran

Il est réservé à Ajouter à…, l'action principale. Exporter devient un
bouton contour. Tout le reste est en encre : l'identifiant (dans la ligne de
métadonnées, en `--ink-3`), les puces des conseils (un petit carré) et des
erreurs (une croix), le lien Je ne connais pas ma VMA (souligné), l'encart
VMA (pointillés `--border-dashed`, bouton contour), les séances liées, le
glossaire, la carte d'astuce. Dans la feuille Ajouter à…, le seul vermillon
est le bouton de confirmation.

### Le pic, pas une dominante

`getDominantZone` s'appelle désormais `getPeakZone`, sans changement de
comportement : ses trente appelants (tri qualité ou facile, badges des
cartes, PDF, ICS, générateur) voulaient tous la zone maximale. L'ancien nom
a disparu, plus personne n'avait besoin d'une zone dominante : la
répartition donne les minutes.

La ligne de chiffres donne la zone la plus haute du corps de séance, avec sa
durée **cumulée** : `Z5 pendant 1 min 30` pour MIX-010, trois fois 30 s. Le
canevas écrivait la durée d'une répétition ; c'est la durée cumulée qui dit
le coût.

### La séance d'abord

Dans l'ordre : fil d'Ariane, ligne de métadonnées (identifiant, catégorie,
niveau, discipline, terrain), titre, **une** ligne de chiffres (durée,
distance, pic), les actions, le profil, la structure, le profil du parcours en
trail, puis **un seul repli**. La bande encadrée de quatre chiffres est
partie, le niveau a rejoint les métadonnées. Jusqu'à 640 px, une seule rangée
remplace le fil d'Ariane et les métadonnées : retour, identifiant et type (plus
la discipline hors course), puis le menu ⋯ ; le titre descend à 26 px, et le
niveau et le terrain se lisent dans le repli. La barre Endurance / Qualité a
quitté la page : elle résumait le profil placé juste dessous.

Sous le profil, l'axe donne le début de chaque phase. L'encart VMA vient après
la structure : il ne la repousse plus.

Hors de la course, la ligne ne réclame pas de VMA : sans distance de plan,
elle n'écrit pas de distance.

Le repli, Conseils, zones et science, est fermé et contient la description, la
répartition, les conseils et erreurs, l'astuce, la nutrition, la science, les
séances liées, le glossaire et les articles. C'est un `<details>`
(`Section collapsible`) : tout est dans le HTML prérendu.

### Le profil et les étapes

Le profil montre chaque segment, jamais condensé. Le toucher ou le parcourir
donne, sur une ligne réservée au-dessus de lui, le nom, la série n/N, la
répétition k/K et l'allure. Toucher une étape ou un compteur (`12 ×`) éclaire
ses blocs ; un second appui éteint. Le lien est `lib/sessionSteps.ts` : une
copie de la séance, libellés remplacés par les chemins des étapes, passée à
`flattenWorkoutSegments`, pour ne pas avoir deux parcours qui divergent.

Profil, ligne de lecture et titre Structure collent sous la barre du site au
défilement, sauf sous 640 px de hauteur de fenêtre.

### Visuel et Texte

En face du titre Structure, une petite bascule (`Segmented`, variante
`zn-segmented--small` : 30 px à l'oeil, 44 px de cible). Le choix est dans
`zoned-settings` (`structureView`, Visuel quand il est absent ou inconnu). Le
premier rendu est toujours Visuel, comme le HTML prérendu, puis le réglage est
lu, sans animation.

**Texte** dit les trois phases en phrases (`lib/sessionText.ts`, FR et EN).
Les libellés du catalogue sont libres : `de` et `à` ne s'écrivent que devant
les mots où ils sont sûrs (footing, gammes, allure, VMA...), ailleurs la
taille et le libellé sont séparés par deux points.

### Une liste unique

En vue Visuel, les phases sont une seule liste dans un seul cadre, à toutes
les largeurs, jamais dépliée.
Une étape est un bouton, grille `42px 1fr auto` d'au moins 44 px : une puce de zone
compacte (`Z1`, `Z1-Z2`, `Z5`, teinte de la zone la plus haute couverte, code
toujours écrit), le libellé avec la cible dessous, la durée. Les
répétitions gardent leur crochet (1 px gris) et leur compteur `3 ×`.

**Exception assumée** : une ligne compteur fait 30 px de haut, sur toute la
largeur. À 44 px, deux répétitions imbriquées prenaient la place de deux
étapes.

Les libellés des étapes ne portent plus de liens de glossaire : un lien dans un
bouton n'est pas permis. Les termes sont dans le repli.

Sans zones enregistrées, la ligne de cible dit `Allure · VMA requise` en
`--ink-3` : on voit ce qu'il manque. Avec une VMA, `6:40 → 5:40 /km`, du plus
lent au plus rapide ; avec seulement une FC max, la plage en bpm.

Le libellé perd la durée qu'il répète (`5min allure course` devient
`Allure course`) par `stripLeadingDuration` (`lib/stepLabel.ts`), à
l'affichage seulement, et seulement quand la durée en tête vaut exactement
celle du bloc. Le catalogue n'est pas réécrit. Une règle QA qui empêcherait
ce préfixe a été proposée, pas activée.

### Les durées

Un seul format, `formatDurationMinutes` : `37 min`, `22 min 30`, `1 h 05`,
`1 h`, `30 s`, avec une espace insécable U+00A0, arrondi une fois à la
seconde. La forme serrée (`37min`, `1h05`) reste disponible par
`{ compact: true }`, pour les cartes de partage PNG et les libellés SVG des
frises, peints à largeur fixe. Les exports FIT, GPX, ICS, PDF et le texte
Strava n'appelaient pas ce formateur.

La durée n'est écrite qu'aux endroits où elle sert : la ligne de chiffres, la
lecture du profil au repos, la durée de chaque phase et de chaque étape.

### Le glossaire et les séances liées

Les termes viennent de la séance elle-même (`findGlossaryForWorkout`,
`lib/content-relationships.ts`) : la mesure qui donne ses allures (VMA en
course, FTP à vélo, CSS en natation), sa zone de pic, son type de séance
puis sa catégorie, ses étiquettes, les zones qu'elle traverse. Un terme
d'une autre discipline est écarté. MIX-010 donne VMA, Zone 5, Allure
spécifique, Affûtage. Neuf termes portaient leur nom anglais en français
(Taper, Race Pace, Long Run...) ; ils ont leur nom français, l'identifiant
et l'URL ne changent pas.

Trois séances liées : les variantes déclarées, puis la même catégorie, puis
la même zone de pic, dans la même discipline, classées par étiquettes
partagées puis durée proche.

## Selon la largeur

Une seule colonne, 720 px au plus (`--page-tool`, `shell.css`), jusqu'à 1023 px. À partir de 1024 px, deux
colonnes dans 1120 px : le profil, haut et collant, à gauche, la structure et sa
bascule à droite, le titre (44 px) et les actions sur la même rangée.

| Largeur | Actions |
|---|---|
| jusqu'à 640 px | dock du pouce, Ajouter à… puis Exporter et le favori ; le menu ⋯ est en haut |
| au-delà | sous le titre |

Le seuil du dock est celui que la page avait déjà (`isPhone`, 640 px).

## Ajouter à…

### Le parcours

Une `Sheet` du bas sur un téléphone, du côté au-delà, comme le sélecteur de
séance du cockpit. De haut en bas : le titre et la séance avec sa durée, un
groupe radio (`fieldset` et `legend`) de quatre choix, puis un bouton
vermillon pleine largeur dont le texte suit le choix.

1. **Aujourd'hui**, avec la date et le nom de la source qui recevra la
   séance (ou nouvelle semaine).
2. **Un autre jour de cette semaine** : Lun à Dim (`aria-pressed`), le jour
   courant présélectionné.
3. **Dans mon plan** : n'existe que si un plan suivi est en cours ou à venir
   (`followedPlans`). Un sélecteur de plan quand il y en a plusieurs, la
   semaine (celle en cours par défaut) et le jour.
4. **Dans une semaine type** : une semaine de Mes semaines et un jour. La
   semaine est un gabarit, on y écrit sans la poser. Sans semaine
   enregistrée, un lien vers la création.

### Le branchement

Aucun nouveau format de stockage (`lib/addToSchedule.ts`) :

- la séance est composée par `sessionFromWorkout`, comme depuis le cockpit
  et la page de la semaine ;
- elle est écrite dans `zoned-plans` sous `withUndoSnapshot`, avec une
  nouvelle valeur `add_session` du `kind` existant ;
- une **date** va dans la source **principale** qui la couvre, dans l'ordre
  du cockpit (`resolveTodaySources` : les plans du plus récent au plus
  ancien, puis les semaines posées). Le nom de cette source est écrit sous
  le choix, avant de confirmer ;
- **sans source** sur cette date, une semaine neuve est créée
  (`createEmptyWeekPlan`), nommée par son lundi, et posée sur ce lundi dans
  `zoned-today` (`placeWeek`) : c'est ce que fait Une nouvelle semaine,
  posée ici dans le cockpit, et la séance est donc visible dans `/today`.

Le retour est un toast : `Ajoutée à mardi 17`, un lien vers le cockpit (ou
vers la semaine du plan, ou vers la semaine type) et **Annuler**. Annuler
rend le plan tel qu'il était (`undoLastChange`) ; pour une semaine créée à
l'occasion, la semaine et sa couche sont supprimées. Le cockpit n'a pas de
lien direct vers un jour : le lien mène à `/today`, qui s'ouvre sur
aujourd'hui.

Tests : `src/lib/addToSchedule.test.ts` (aujourd'hui dans le plan suivi, un
autre jour, une semaine type, l'annulation, la semaine neuve et son
annulation, l'absence de Dans mon plan sans plan suivi).

## Accessibilité

- Le profil est une image (`role="img"`) dont le libellé le résume ; au
  clavier on passe par les étapes et les compteurs (`aria-pressed`).
- La barre de répartition est décorative et doublée d'un vrai `<table>` avec sa légende.
- Les cibles font au moins 44 px (étapes, bascule, puces du glossaire, jours,
  boutons du dock, Modifier), compteurs exceptés.
- L'information ne passe jamais par la couleur seule : le code de zone est
  toujours écrit.
