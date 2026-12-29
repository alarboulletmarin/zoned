# La page d'un plan

Ce document fixe comment on lit et comment on modifie une semaine sur
`/plan/:id`, et pourquoi. Lire avant de toucher `src/pages/PlanViewPage.tsx`
ou `src/components/domain/plan/`. Issue : #210.

## Ce qui n'allait pas

1. Sous 1024 px, changer de semaine se faisait dans une barre flottante en bas,
   qui recouvrait les séances. Aucun glissé.
2. Entrer en mode Modifier remplaçait tout l'arbre : titre, barres et anneaux
   partaient, une seconde semaine arrivait, sans transition.

## Changer de semaine

En tête, sur une seule ligne : le nom du plan (en ellipse), J-N si une course
est visée, et Cette semaine, dans une place réservée, visible quand on regarde
une autre semaine. Sous 1024 px cette ligne est sous les outils, Cette semaine à
droite ; au-delà elle est dans la même rangée qu'eux (Le plan, Modifier, menu).
La date de la course est dans Le plan.

La barre de semaine vient dessous, sur toute la largeur de la page, et colle sous
la barre du site au défilement. Elle porte les deux flèches (44 px), Semaine N
sur M, la phase et les dates, et sous elles la frise : une colonne par semaine,
hauteur selon le volume, remplie quand la semaine est passée, contour plein pour
la semaine en cours, pointillé à venir. La frise défile et garde la semaine
choisie visible. Sous 1024 px ses colonnes font 44 px et elle va d'un bord à
l'autre de l'écran ; au-delà elles sont fluides (plancher de 44 px), ses barres
font 56 px et les phases sont nommées dessous. Le titre de la semaine ouvre
Le plan.

Dès 1024 px, deux colonnes sous la barre : les barres des jours et les anneaux à
gauche (380 px, collants si la fenêtre fait au moins 700 px de haut), les jours à
droite.

Au doigt, les semaines sont côte à côte sur une piste (`useWeekPager`) : barres,
anneaux et jours suivent le doigt, la semaine voisine se découvre à côté, une
semaine par geste, résistance aux deux bornes, sans jamais prendre le défilement
vertical ni la poignée d'une séance. La voisine n'est montée que le temps du
geste, `inert` et sans audit ; elle montre le même jour à la même hauteur, donc
rien ne saute quand elle devient la semaine regardée. Au lâcher, la piste part
sans attendre que React ait rendu la semaine : le contenu change en route, à
position égale (`landingOffset`). Un glissé peut rattraper la piste en vol. Sous
1024 px, flèches, frise et clavier font glisser la même piste ; au-delà la semaine
sort et entre de quelques pixels (`animations.css`), une page entière qui file
serait trop. Au clavier, les flèches gauche
et droite font de même (`lib/weekKeys.ts`), sauf dans un champ, un menu, une
boîte de dialogue ou un choix groupé, et sauf touche maintenue ou combinée.

## Après la course

Un plan de course finit par une à trois semaines de récupération (`planGenerator/raceRecovery.ts`), ajoutées en dernier : la préparation ne change pas. En haut de ces semaines, `RaceRecoveryPanel` porte le bilan de la course (`plan.raceDebrief`), qui s'enregistre toujours ; ce qu'il change aux séances passe par l'aperçu d'adaptation et s'annule. `appliedMode` dit avec quel bilan les séances ont été écrites : tant qu'il diffère, le bouton Voir ce qui change reste là. Une douleur localisée retire toute course jusqu'à ce que la personne dise qu'elle est passée. Le bilan est une donnée de santé : il n'entre jamais dans un lien de partage.

Les conseils du jour vivent dans `src/data/race-recovery/`, par jour et non par séance : une séance déplacée ne les rend pas faux. Ceux des premiers jours (repos, courbatures au plus fort) se comptent depuis la course ; les suivants suivent les semaines de récupération, qui commencent le lundi après la semaine de course, comme les séances. Après une course en semaine, un conseil des premiers jours déjà dépassé laisse la place au suivant. Dès le jour de la course, la semaine de course montre le bilan et les conseils des jours qui restent. La consigne d'arrêt reste sous les conseils ; les signes d'urgence s'affichent la première semaine après un marathon, un trail ou un ultra, et toujours en cas de douleur. Les deux portes de fin s'ouvrent le samedi de la dernière semaine.

## Adapter mon plan

Une entrée, dans le menu ··· et sur `/today` (`AdaptPlanSheet`) : ce qui se passe, les détails, puis la liste datée de ce qui change. Rien ne s'applique sans cet aperçu. Elle remplace le gestionnaire d'indisponibilités et Replanifier (#301, #302).

Le moteur est `planGenerator/adaptPlan.ts`, pur. Il travaille sur des paires (la séance d'avant, celle d'après) : l'aperçu se lit dans le résultat, il n'est pas tenu à côté. Appliquer recalcule la proposition sur le plan enregistré et n'écrit que si elle est identique à ce qui était affiché.

- **Vacances** : sans courir, les jours se vident et s'ajoutent à `config.unavailabilities` ; un peu, trois footings de 40 min au plus par semaine ; comme d'habitude, rien ne change.
- **Indisponible** : la liste des jours, celle de l'ancien gestionnaire comprise, sans conversion. Une séance clé ou une sortie longue cherche d'abord un autre jour de sa semaine, à deux jours des autres séances dures, quitte à prendre la place d'un footing. Le reste est retiré.
- **Besoin de repos** : fatigue, tout devient facile ; petite douleur, vélo et natation à la place de la course ; maladie, plus rien.
- **Reprise** : jusqu'à 5 jours d'arrêt, rien. De 6 à 13 jours, une semaine à 70 % sans séance clé. À partir de 14 jours, 50 % sans séance clé, puis 75 et 90 % (après des vacances 70, 85 et 95 %). Au-delà de quatre semaines, 33, 50, 65, 80 puis 90 %. Une douleur demande 60, 75 et 85 % dès 3 jours. Des vacances légères de 8 à 13 jours reprennent à 70 %, dès 14 jours à 70, 85 et 95 %, et une fatigue de 8 jours ou plus à 90 % : on a continué à courir, la séance clé reste donc en place. L'arrêt commence à la dernière sortie courue : des séances sautées juste avant en font partie. Le plan remonte ensuite d'environ 10 % par semaine depuis ce qui a été couru sur les trois dernières semaines pleines, pas depuis ce qui était prévu ; une séance jamais cochée compte comme courue. `fullDurationMin` garde la durée d'origine : toute baisse se compte depuis elle, donc un arrêt prolongé ou la même demande faite deux fois ne réduit pas deux fois.
- **Trop facile** : 10 % de plus portés par les footings, dans le prochain bloc, sans dépasser 10 % d'une semaine à l'autre ni le pic du plan. **Trop dur** : 10 % de moins la semaine suivante, ou 15 % puis 5 % si cela dure.

Jamais touchés : la semaine de la course, les séances closes, les jours passés. L'affûtage ne peut que baisser. Après la course, le bilan décide : des jours sans courir vident ces semaines, rien d'autre ne les change.

Une séance d'un jour pris est retirée, et non marquée sautée : sautée, elle comptait comme une semaine ratée dans l'adaptation de fin de semaine (`adapt.ts`), qui proposait alors une récupération de plus. Cette adaptation passe par le même moteur et change maintenant les séances, pas seulement le chiffre de volume. Annuler rend le plan à l'octet près ; seul le point d'annulation d'avant est perdu.

## Modifier sur place

`?mode=edit` ne change pas de page. La même `PlanDayList` reste montée et
change de mode : la coche laisse la place à la poignée, le menu de la carte
s'ouvre, Ajouter une séance pousse sous chaque jour, le fond passe au papier
enfoncé, les outils laissent la place à Annuler / Enregistrer dans la même
rangée. Les barres et les anneaux restent : rien ne bouge au-dessus du premier
jour. Le mouvement ne joue qu'au passage d'un mode à l'autre, jamais au
chargement (`design/motion.css`), y compris sur un lien direct `?mode=edit`.

On modifie la semaine regardée, et la navigation reste active : le brouillon
(`usePlanEditMode`) couvre toutes les semaines visitées jusqu'à Enregistrer.
Déplacer propose la semaine d'avant, celle-ci et la suivante.

Annuler et Enregistrer prennent la place des outils, dans leur rangée, qui colle
alors au-dessus de la barre de semaine, à toutes les largeurs. Les panneaux sous le titre gardent leur place
mais sont inertes, et Plans, le menu et les constats partent : tout ce qui
écrirait dans le plan à côté du brouillon. Le jour regardé reste à sa hauteur à
l'entrée et à la sortie (`holdViewedDay`), comme au changement de semaine.

## Ce qui est parti, et pourquoi

- Le dock du bas et la barre Annuler / Enregistrer flottante : tout est en haut.
- Le bandeau d'anneaux au défilement : la barre de semaine prend sa place. Les
  anneaux restent sous les barres des jours.
- Les semaines chargées une à une en édition, et le glisser d'une semaine à
  l'autre : la navigation et Déplacer les remplacent.
