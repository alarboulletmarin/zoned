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

Sous 1024 px, une seule ligne sous les outils : le nom du plan (en ellipse),
J-N si une course est visée, et Cette semaine à droite, dans une place réservée,
visible quand on regarde une autre semaine. La date de la course est dans Le plan.

La barre de semaine vient dessous et colle sous la barre du site au défilement.
Elle porte les deux flèches (44 px), Semaine N sur M, la phase et les dates, et
sous elles la frise, d'un bord à l'autre : une colonne de 44 px par semaine,
hauteur selon le volume, remplie quand la semaine est passée, contour plein pour
la semaine en cours, pointillé à venir. La frise défile et garde la semaine
choisie visible. Le titre de la semaine ouvre Le plan.

Au doigt, la liste des jours se glisse d'une semaine à l'autre : le contenu suit
le doigt, une semaine par geste, résistance aux deux bornes, sans jamais prendre
le défilement vertical ni la poignée d'une séance. Dès 1024 px la même barre et
la même frise vivent dans la colonne de gauche.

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

Annuler et Enregistrer prennent la place des outils : la rangée du haut sous
1024 px, où elle colle au-dessus de la barre de semaine, la colonne fixe au-delà. Les panneaux sous le titre gardent leur place
mais sont inertes, et Plans, le menu et les constats partent : tout ce qui
écrirait dans le plan à côté du brouillon. Le jour regardé reste à sa hauteur à
l'entrée et à la sortie (`holdViewedDay`), comme au changement de semaine.

## Ce qui est parti, et pourquoi

- Le dock du bas et la barre Annuler / Enregistrer flottante : tout est en haut.
- Le bandeau d'anneaux au défilement : la barre de semaine prend sa place. Les
  anneaux restent sous les barres des jours.
- Les semaines chargées une à une en édition, et le glisser d'une semaine à
  l'autre : la navigation et Déplacer les remplacent.
