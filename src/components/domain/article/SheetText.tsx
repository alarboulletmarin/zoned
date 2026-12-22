import { GlossaryLinkedText } from "@/components/domain/GlossaryLinkedText";
import { localePath } from "@/i18n/languages";
import { useLanguage } from "@/lib/i18n-utils";

/**
 * The text of a sheet.
 *
 * Handles the markdown-ish subset the sheets use: headings, bold, links and
 * bullet lists. Everything it emits carries a `.zn-prose__*` class, the reading
 * treatment lives in `src/styles/components/learn.css` and is shared with the
 * guides.
 */
export function SheetText({ content }: { content: string }) {
  const lang = useLanguage();
  const lines = content.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let key = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={key++} className="zn-prose__list">
        {listItems.map((item, i) => (
          <li key={i}>{parseInline(item)}</li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  const parseInline = (text: string): React.ReactNode => {
    // Split on bold markers and links, producing React elements
    const parts: React.ReactNode[] = [];
    let partKey = 0;

    // Combined regex to find **bold** or [link text](url)
    const inlineRegex = /(\*\*(.*?)\*\*)|(\[(.*?)\]\((.*?)\))/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = inlineRegex.exec(text)) !== null) {
      // Add plain text before this match
      if (match.index > lastIndex) {
        const plainText = text.slice(lastIndex, match.index);
        parts.push(<GlossaryLinkedText key={partKey++} text={plainText} />);
      }

      if (match[2] !== undefined) {
        // Bold: **text**
        parts.push(<strong key={partKey++}>{match[2]}</strong>);
      } else if (match[4] !== undefined && match[5] !== undefined) {
        // Link: [text](url)
        parts.push(
          <a key={partKey++} href={/^\/(?:workout|glossary|learn|nutrition|collections|calculators|library|guides|plans\/methodology|plan\/(?:prebuilt|new\/prebuilt)|weeks\/(?:prebuilt|new\/prebuilt))(?:[/?#]|$)/.test(match[5]) ? localePath(match[5], lang) : match[5]} className="zn-prose__link">
            {match[4]}
          </a>,
        );
      }

      lastIndex = match.index + match[0].length;
    }

    // Add remaining plain text
    if (lastIndex < text.length) {
      const plainText = text.slice(lastIndex);
      parts.push(<GlossaryLinkedText key={partKey++} text={plainText} />);
    }

    // If no inline formatting found, just use GlossaryLinkedText for the whole thing
    if (parts.length === 0) {
      return <GlossaryLinkedText text={text} />;
    }

    return <>{parts}</>;
  };

  for (const line of lines) {
    // Headers
    if (line.startsWith("## ")) {
      flushList();
      const headerText = line.slice(3).trim();
      const headerId = headerText
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-");
      elements.push(
        <h2 key={key++} id={headerId} className="zn-prose__h2">
          {headerText}
        </h2>,
      );
      continue;
    }

    if (line.startsWith("### ")) {
      flushList();
      elements.push(
        <h3 key={key++} className="zn-prose__h3">
          {line.slice(4)}
        </h3>,
      );
      continue;
    }

    if (line.startsWith("- ")) {
      listItems.push(line.slice(2));
      continue;
    }

    if (line.trim() === "") {
      flushList();
      continue;
    }

    // Regular paragraph
    flushList();
    elements.push(
      <p key={key++} className="zn-prose__p">
        {parseInline(line)}
      </p>,
    );
  }

  flushList();

  return <>{elements}</>;
}
