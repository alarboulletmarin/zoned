import { GlossaryLinkedText } from "@/components/domain/GlossaryLinkedText";
import { useLocalize } from "./useLocalize";

/** `text` with its `backtick` spans as <code>, for the few texts written in Markdown. */
function withCode(text: string) {
  return text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part));
}

/** Catalogue text inline. Without a fallback it is the bare string, so French and
 *  English markup is unchanged; with one, the text gets its `lang` and the
 *  translate button follows it. `glossary` renders it through GlossaryLinkedText
 *  instead, with that element's tag and class. Not for inside a link or a
 *  button: use `useLocalize` there and set only `lang`. */
export function LocalText({ of, field, kind, glossary, code }: {
  of: object | null | undefined;
  field: string;
  kind?: string;
  /** Render `backtick` spans as inline code. */
  code?: boolean;
  glossary?: { as?: "p" | "span"; className?: string };
}) {
  const { value, lang, mark } = useLocalize().text(of, field, { kind });
  if (glossary) return <GlossaryLinkedText {...glossary} text={value} lang={lang} after={mark} />;
  const body = code ? withCode(value) : value;
  if (!mark) return <>{body}</>;
  return (
    <>
      <span lang={lang}>{body}</span>
      {mark}
    </>
  );
}
