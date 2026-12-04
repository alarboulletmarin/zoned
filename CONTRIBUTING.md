# Contribuer à Zoned

Merci de votre intérêt pour Zoned ! Ce projet est une bibliothèque open source de séances de course à pied, construite sur un système d'entraînement à 6 zones. Toute contribution est la bienvenue, que vous soyez coureur débutant ou entraîneur confirmé.

## Comment contribuer

Il y a quatre façons de contribuer :

### 1. Via les modèles d'issue GitHub

La méthode la plus simple pour proposer une séance.

- **[Idée de séance](https://github.com/alarboulletmarin/zoned/issues/new?template=workout_idea.md)** : pour partager une idée rapide, sans détails techniques.
- **[Soumission détaillée](https://github.com/alarboulletmarin/zoned/issues/new?template=workout_detailed.md)** : pour soumettre une séance complète avec blocs, zones et conseils, alignée sur le format `WorkoutTemplate`.

### 2. Via une Pull Request avec les données JSON

Pour les contributeurs techniques, vous pouvez proposer directement le fichier JSON.

1. Forkez le dépôt.
2. Ajoutez votre séance dans le fichier JSON de sa catégorie, dans `src/data/workouts/`.
3. Respectez les conventions (voir ci-dessous).
4. **Validez votre JSON** avant d'ouvrir la PR :

   ```bash
   bun run scripts/qa-workout-schema.ts                                    # tout le catalogue
   bun run scripts/qa-workout-schema.ts --file src/data/workouts/vma.json  # un seul fichier
   ```

   Le script **échoue** (code de sortie non nul), il n'avertit pas. Il tourne sur chaque Pull Request en CI : une séance invalide passe au rouge avant la fusion, pas au déploiement.
5. Lancez `bun run check` (voir [Tester en local](#tester-en-local)).
6. Ouvrez une Pull Request vers la branche `develop` (`main` ne reçoit que les releases).

### 3. Via le formulaire intégré

Un formulaire de contribution est accessible directement dans l'application, à `/contribute`.

### 4. Traduire Zoned

`/contribute?mode=translation` montre où en est chaque langue et ce qui manque, domaine par domaine. Dans une langue partiellement traduite, chaque texte affiché en anglais a un bouton Traduire qui prépare une issue. Pour un lot, ouvrez une Pull Request avec le [modèle de traduction](https://github.com/alarboulletmarin/zoned/compare/develop...?template=translation.md). Pour une nouvelle langue, ouvrez une issue « New language ».

## Conventions

### Identifiants de séances

Chaque séance a un identifiant unique au format `PREFIX-XXX` (numéro à 3 chiffres, à partir de 001).

| `category`      | Fichier                              | Préfixe       | Exemple    |
|-----------------|--------------------------------------|---------------|------------|
| recovery        | `recovery.json`                      | `REC`         | `REC-011`  |
| endurance       | `endurance.json`                     | `END`         | `END-015`  |
| tempo           | `tempo.json`                         | `TMP`         | `TMP-008`  |
| threshold       | `threshold.json`                     | `THR`         | `THR-012`  |
| vma_intervals   | `vma.json`                           | `VMA`         | `VMA-030`  |
| long_run        | `long_run.json`                      | `SL` et `LR`  | `LR-016`   |
| hills           | `hills.json`                         | `HIL`         | `HIL-010`  |
| fartlek         | `fartlek.json`                       | `FAR`         | `FAR-005`  |
| race_pace       | `race_pace.json`                     | `RP`          | `RP-009`   |
| mixed           | `mixed.json`                         | `MIX`         | `MIX-007`  |
| assessment      | `assessment.json`                    | `ASS`         | `ASS-003`  |
| trail           | `trail.json`                         | `TRL`         | `TRL-012`  |
| (vélo)          | `cycling.json`                       | `CYC`         | `CYC-010`  |
| (natation)      | `swimming.json`                      | `SWM`         | `SWM-010`  |
| (renforcement)  | `src/data/strength/sessions/*.json`  | `STR`         | `STR-017`  |

Trois détails qui ne se devinent pas :

- La catégorie s'écrit `vma_intervals` dans le type et dans le JSON, alors que le fichier s'appelle `vma.json`.
- `long_run.json` accepte deux préfixes : `SL-001` à `SL-012` (l'ancien « Sortie Longue ») puis `LR-013` à `LR-016`. Le compteur est partagé : le prochain est `LR-017`, pas `LR-005`. Les nouvelles sorties longues utilisent `LR`.
- `cycling.json` et `swimming.json` ne sont pas des catégories : les séances y portent une `category` de course (`endurance`, `threshold`...) et un champ `discipline`. Les séances de renforcement vivent dans `src/data/strength/sessions/`, une `StrengthCategory` par fichier.

Vérifiez le dernier identifiant utilisé dans le fichier JSON avant d'en attribuer un nouveau. Un identifiant est définitif : les plans, les favoris et les liens de partage se résolvent par lui.

### Structure WorkoutTemplate

Le format complet vit dans **[docs/workout-format.md](docs/workout-format.md)** : champs obligatoires et optionnels, arbre `WorkoutStep`, spécifications de zone, champs trail, `scaling`, séances de renforcement, exemple commenté de bout en bout.

C'est la référence unique, en anglais parce qu'elle nomme du code, et elle vaut pour les deux moitiés de ce document. Ce fichier-ci décrit le processus de contribution, pas le format.

### Bilingue

Toutes les séances doivent inclure les textes en français (champ principal) et en anglais (champ `*En`). Le français est la langue primaire du projet. Le validateur refuse une séance dont un champ `*En` manque, ou dont un tableau `*En` n'a pas la même longueur que son équivalent français.

## Tester en local

Il faut [Bun](https://bun.sh) (la version utilisée par la CI est dans `.bun-version`).

```bash
bun install
bun run dev     # serveur de développement sur http://localhost:5173
bun run check   # les mêmes contrôles que la CI, à lancer avant d'ouvrir la PR
```

`bun run check` enchaîne la vérification des types, les tests, la parité FR/EN, la typographie, la surface des erreurs, les sélecteurs de langue, les icônes, les couleurs de zones et le schéma des séances. Si ça passe chez vous, la CI passe aussi.

## Code de conduite

Ce projet suit le [code de conduite Contributor Covenant](CODE_OF_CONDUCT.md). Soyez bienveillant dans vos échanges, acceptez les retours constructifs et concentrez-vous sur ce qui est le mieux pour la communauté.

## Licence des contributions

En proposant une contribution, vous confirmez avoir le droit de la soumettre et vous conservez votre droit d'auteur. Les contributions aux séances et aux plans, y compris leurs traductions, sont publiées sous [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Le code, l'interface et les autres contributions originales au projet sont publiés sous [MIT](LICENSE). Les ressources tierces conservent leurs propres licences.

Concrètement : ne soumettez que ce que vous avez écrit vous-même, ou du contenu dont la licence autorise cette redistribution. Ne recopiez pas une séance, un article ou une traduction depuis un livre, un site ou une application tierce. Citer une source, en revanche, est encouragé : une référence bibliographique attribuée à son auteur renforce la page méthodologie.

**Il n'y a aucun CLA à signer.**

---

# Contributing to Zoned (English)

Thank you for your interest in Zoned! This project is an open-source running workout library based on a 6-zone training system. All contributions are welcome, whether you are a beginner runner or an experienced coach.

## How to contribute

### 1. Via GitHub issue templates

The simplest way to suggest a workout.

- **[Workout idea](https://github.com/alarboulletmarin/zoned/issues/new?template=workout_idea.md)**: share a quick idea without technical details.
- **[Detailed submission](https://github.com/alarboulletmarin/zoned/issues/new?template=workout_detailed.md)**: submit a complete workout with blocks, zones and tips, aligned with the `WorkoutTemplate` format.

### 2. Via a Pull Request with JSON data

For technical contributors, you can directly propose the JSON file.

1. Fork the repository.
2. Add your workout to the appropriate category file in `src/data/workouts/`.
3. Follow the conventions described in the French half above (the ID table, bilingual fields, the `WorkoutTemplate` structure).
4. **Validate your JSON** before opening the PR:

   ```bash
   bun run scripts/qa-workout-schema.ts                                    # whole catalogue
   bun run scripts/qa-workout-schema.ts --file src/data/workouts/vma.json  # one file
   ```

   The script **fails** with a non-zero exit code, it does not warn. It runs on every Pull Request in CI, so an invalid workout goes red before merge rather than on deploy.
5. Run `bun run check` (see [Local testing](#local-testing)).
6. Open a Pull Request against the `develop` branch (`main` only receives releases).

### 3. Via the in-app form

A built-in contribution form is available at `/contribute`.

### 4. Translating Zoned

`/contribute?mode=translation` shows where each language stands and what is missing, area by area. In a partly translated language, every text shown in English has a Translate button that prepares an issue. For a batch, open a Pull Request with the [translation template](https://github.com/alarboulletmarin/zoned/compare/develop...?template=translation.md). For a new language, open a "New language" issue.

## Workout format

The full format lives in **[docs/workout-format.md](docs/workout-format.md)**: required and optional fields, the `WorkoutStep` tree, zone specs, trail fields, `scaling`, strength sessions, and a fully worked example.

It is the single reference, shared by both halves of this document. This file covers the contribution process, not the format.

## Local testing

You need [Bun](https://bun.sh) (CI uses the version in `.bun-version`).

```bash
bun install
bun run dev     # dev server at http://localhost:5173
bun run check   # the same checks as CI, run it before opening the PR
```

`bun run check` runs the typecheck, the tests, FR/EN parity, typography, error surfacing, language selectors, icons, zone colours and the workout schema. If it passes on your machine, CI passes too.

## Code of conduct

This project follows the [Contributor Covenant code of conduct](CODE_OF_CONDUCT.md). By contributing, you agree to maintain a respectful and inclusive environment. Be kind, accept constructive feedback, and focus on what is best for the community.

## Licensing of contributions

By submitting a contribution, you confirm that you have the right to submit it and retain your copyright. Contributions to workouts and plans, including translations, are published under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Code, interface text and other original contributions to the project are published under [MIT](LICENSE). Third-party resources retain their own licences.

In practice: submit only what you wrote yourself, or content whose licence permits this redistribution. Do not copy a workout, an article or a translation out of a book, a website or a competing app. Citing a source is the opposite of a problem. An attributed reference strengthens the methodology page.

**There is no CLA to sign.**
