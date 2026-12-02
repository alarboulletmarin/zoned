import { GlossaryLinkedText } from "@/components/domain/GlossaryLinkedText";
import { useLocalize } from "./useLocalize";

/** Catalogue text inline. Without a fallback it is the bare string, so French and
 *  English markup is unchanged; with one, the text gets its `lang` and the
 *  translate button follows it. `glossary` renders it through GlossaryLinkedText
 *  instead, with that element's tag and class. Not for inside a link or a
 *  button: use `useLocalize` there and set only `lang`. */
export function LocalText({ of, field, kind, glossary }: {
  of: object | null | undefined;
  field: string;
  kind?: string;
  glossary?: { as?: "p" | "span"; className?: string };
}) {
  const { value, lang, mark } = useLocalize().text(of, field, { kind });
  if (glossary) return <GlossaryLinkedText {...glossary} text={value} lang={lang} after={mark} />;
  if (!mark) return value;
  return (
    <>
      <span lang={lang}>{value}</span>
      {mark}
    </>
  );
}
