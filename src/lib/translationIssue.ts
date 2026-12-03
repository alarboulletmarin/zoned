import type { TextSource } from "@/i18n/overlay";

type Text = string | string[];

export type TranslationIssueInput = {
  lang: string;
  languageLabel: string;
  source: TextSource | undefined;
  /** Readable field name, for a block the catalogue index could not place. */
  field: string;
  pageUrl: string;
  fr: Text | undefined;
  en: Text | undefined;
  /** As typed: for a list, one item per line. */
  translation: string;
};

const quote = (text: Text | undefined) =>
  (Array.isArray(text) ? text.map((item) => `- ${item}`) : (text ?? "").split("\n")).map((line) => `> ${line}`).join("\n");

/** What the panel types, in the shape of the overlay: a list stays a list. */
export function translationValue(fr: Text | undefined, translation: string): Text {
  const text = translation.trim();
  return Array.isArray(fr) ? text.split("\n").map((line) => line.trim()).filter(Boolean) : text;
}

/** A prefilled issue for one passage: where it lives, the French source, the
 *  English shown now, the translation, and the overlay entry ready to paste. */
export function buildTranslationIssue(input: TranslationIssueInput): { title: string; body: string } {
  const { lang, languageLabel, source, field, pageUrl, fr, en, translation } = input;
  const where = source ? `${source.collection} · ${source.id} · ${source.path}` : field;
  const value = translationValue(fr, translation);
  const lines = [
    "> Feel free to answer in French. Les réponses en français sont les bienvenues.",
    "",
    `**Language:** ${languageLabel} (\`${lang}\`)`,
    source ? `**File:** \`src/data/i18n/${lang}/${source.collection}.json\`` : `**Field:** ${field}`,
    ...(source ? [`**Item:** \`${source.id}\``, `**Path:** \`${source.path}\``] : []),
    `**Page:** ${pageUrl}`,
    "",
    "## French (original)",
    "",
    quote(fr),
    "",
    "## English (shown now)",
    "",
    quote(en),
    "",
    `## ${languageLabel}`,
    "",
    Array.isArray(value) ? value.map((item) => `- ${item}`).join("\n") : value,
  ];
  if (source) {
    lines.push("", "## Overlay entry", "", "```json", JSON.stringify({ [source.id]: { [source.path]: value } }, null, 2), "```");
  }
  return { title: `[i18n] ${lang} · ${where}`, body: lines.join("\n") };
}
