## Translation

<!-- Langue, domaine, ce que la PR traduit / Language, area, what this PR translates -->

- **Language (code):**
- **Area:** interface / sessions / plans / glossary / articles / other
- **Closes:** #

## Checklist

- [ ] Translated from the French original (the English is already a translation)
- [ ] `{{variables}}`, tags and units kept as they are
- [ ] Medical warnings translated in full, never summarised
- [ ] Overlay entries keep their `$src` from `bun run report:i18n --template <code> <collection>`
- [ ] No `«` `»` `—` `–` in the text (`bun run check:typography`)
- [ ] `bun run check:i18n` and `bun run report:i18n <code>` pass (no unknown or stale entry)
- [ ] My own words, no unreviewed machine translation; licensed under the terms of the original (CC BY 4.0 for workouts and plans, MIT for the interface and other original project contributions)
