import type { CSSProperties, ReactNode } from "react";

export interface SheetBar {
  label: ReactNode;
  value: ReactNode;
  /** Length, in the unit of `max`. 0 draws no bar. */
  to: number;
  from?: number;
  /** Drawn in the accent colour: the one bar the sheet talks about. */
  mark?: boolean;
}

interface SheetBarsProps {
  title: string;
  caption: string;
  bars: SheetBar[];
  /** The full length of a track. Defaults to the longest bar. */
  max?: number;
  /** Rows for named things, columns for a run of weeks or distances. */
  layout?: "rows" | "columns";
  legend?: { label: ReactNode; mark?: boolean }[];
}

/**
 * The bar chart of an article sheet. Plain HTML: every label and figure is
 * text, so it reflows on a phone and a screen reader gets it as a list.
 */
export function SheetBars({ title, caption, bars, max, layout = "rows", legend }: SheetBarsProps) {
  const full = max ?? Math.max(...bars.map((bar) => bar.to));
  return (
    <SheetFigure title={title} caption={caption}>
      <ul className="zn-sheetbars" data-layout={layout}>
        {bars.map(({ label, value, from = 0, to, mark }, i) => (
          <li
            key={i}
            data-mark={mark || undefined}
            style={{ "--from": from / full, "--size": (to - from) / full } as CSSProperties}
          >
            <span className="zn-sheetbars__label">{label}</span>
            <span className="zn-sheetbars__value">{value}</span>
            {(to > 0 || layout === "columns") && <span className="zn-sheetbars__track" aria-hidden="true" />}
          </li>
        ))}
      </ul>
      {legend && (
        <ul className="zn-sheetfig__legend">
          {legend.map((entry, i) => (
            <li key={i}>
              <i className="zn-sheetfig__key" data-mark={entry.mark || undefined} />
              {entry.label}
            </li>
          ))}
        </ul>
      )}
    </SheetFigure>
  );
}

/** The card every chart of a sheet sits in: what it shows, then the drawing. */
export function SheetFigure({ title, caption, children }: { title: string; caption: string; children: ReactNode }) {
  return (
    <figure className="zn-sheetfig">
      <figcaption>
        <span className="zn-sheetfig__title">{title}</span>
        <span className="zn-sheetfig__caption">{caption}</span>
      </figcaption>
      {children}
    </figure>
  );
}
