# La création de séance

Ce document fixe ce que fait la page de création (`/workout/builder` et `/workout/builder/:id`), et pourquoi. Le lire avant de toucher `src/pages/WorkoutBuilderPage.tsx`, `src/components/domain/compose/` ou `src/lib/compose/`.

Issue : #365. Demandes d'origine : #61 (modifier sans modale), #67 (les langues, qui reste ouverte).

## Ce qui n'allait pas

1. Une séance simple demandait des dizaines de gestes : un panneau, des curseurs, une modale par bloc.
2. Le profil était loin de ce qu'on modifiait.
3. Le brouillon et la séance enregistrée étaient deux choses, avec un bouton Enregistrer entre les deux.
4. Une montre recevait la durée estimée d'un 400 m, pas 400 m.

## Les choix

### La phrase et la liste sont la même séance

On écrit « 15 min facile, 10x400 récup 1 min, 10 min calme », la liste se dessine. On touche la liste, la phrase se réécrit. Un mot inconnu est signalé, le reste est gardé.

La phrase n'est **pas** la donnée. La donnée reste `WorkoutTemplate` (`docs/workout-format.md`). Reprendre la phrase d'une séance riche ne doit rien effacer de ce qu'elle ne sait pas dire : `merge` (`src/lib/compose/tree.ts`) compare l'ancienne phrase relue et la nouvelle, et ne change que les blocs qui diffèrent. Les autres gardent leur source au champ près (`Step.src`).

### Une langue, un lexique

`src/lib/compose/lexicon/<code>.ts` dit comment on parle, `words.ts` comment Zoned écrit. Les lexiques se chargent à la demande : la langue affichée, puis l'anglais et le français, pour qu'une phrase dictée dans une autre langue passe aussi. Ajouter une langue, c'est ajouter ces deux entrées (`tsc` les réclame), les phrases de `phrase.sentences.ts`, et les clés `workoutBuilder.compose`.

### Tout se règle dans la page

Pas de modale ni de panneau. Le nombre de répétitions se règle dans la ligne. Un bloc touché déplie ses réglages dessous, un seul à la fois ; Échap ou un second toucher le referme et rend le focus à la ligne. Glisser a toujours son équivalent en boutons, et la nouvelle place est annoncée.

Deux fenêtres restent : la feuille de partage, et la question posée avant quand un bloc impose une allure.

### Récupérer entre, pas après

La récupération court entre les répétitions (`between`). « Récupérer aussi après la dernière » la déplace dans la boucle (`steps`), sans champ de plus.

### Enregistrée au fil de l'eau

`useAutosave` écrit 400 ms après une modification, et en quittant l'écran. Quatre règles :

- ouvrir une séance sans la modifier n'écrit rien ;
- une écriture refusée laisse un seul message sur la page, et l'écran garde tout ;
- une séance ouverte dans deux fenêtres n'est jamais écrasée en silence : `saveCustomWorkout` compare avec la version lue et refuse, la page demande laquelle garder. Partir sans choisir garde les deux ;
- une séance vidée qui venait de naître disparaît, une séance déjà enregistrée garde sa dernière version.

### Terminer

Terminer mène à la page de séance, où sont le favori, l'export et Ajouter à…. Venu d'une semaine, il pose la séance sur le jour visé.

### Partager une allure

Une allure en min/km ne vaut que pour qui l'a écrite. `ShareDialog` demande donc « Garder mon allure » ou « Adapter à chacun ». Adapter partage une copie en part de VMA ; la séance de la personne ne change pas.

## Le vélo et la natation

La phrase ne parle que de course. Une séance personnelle d'un autre sport ne s'ouvre pas ici : on peut la renommer, l'exporter ou la supprimer, jamais la convertir.

## Ce qui garde ces règles

- `template.test.ts` : l'aller-retour du catalogue entier, champ par champ.
- `phrase.test.ts` et `phrase.sentences.ts` : une trentaine de phrases par langue, et des séances tirées au hasard.
- `builderSentences.test.ts` : les exemples et les blocs à ajouter se lisent dans chaque langue.
- `shareCompat.test.ts` : les liens déjà envoyés.
- `customWorkoutStorage.compat.test.ts` : les séances déjà enregistrées, et les deux fenêtres.
