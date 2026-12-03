---
name: New language
about: Propose a language for Zoned, and say whether you will translate it
title: "[i18n] New language: "
labels: i18n
assignees: ''
---

> Feel free to answer in French. Les réponses en français sont les bienvenues.

## Language

- **Name, in the language itself:**
- **Code (BCP 47, e.g. `it`, `pt-BR`):**

## Who translates it

- [ ] I will translate it myself
- [ ] I can review someone else's translation
- [ ] I am only asking for it

A language is added once someone commits to translating it: the interface first
(`src/i18n/locales/<code>/`), then the catalogue, area by area (`src/data/i18n/<code>/`).
French and English are always complete; any other language falls back to English, then French,
and Zoned shows how much of it is translated.

## Notes

<!-- Regional variants, typography (quotes, decimal comma), anything a reviewer should know. -->
