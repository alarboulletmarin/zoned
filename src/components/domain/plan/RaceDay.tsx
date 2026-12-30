import { FinishIcon } from "@/components/domain/ConceptIcon";

/** La course : le drapeau, son titre, et ce qu'il faut en savoir. */
export function RaceDay({ title, lines }: { title: string; lines: (string | null | undefined)[] }) {
  return (
    <div className="zn-plansess__race">
      <FinishIcon size={20} />
      <span className="zn-plansess__racename">
        <span>{title}</span>
        {lines.map((line) => line && <span key={line} className="zn-plansess__racesub">{line}</span>)}
      </span>
    </div>
  );
}
