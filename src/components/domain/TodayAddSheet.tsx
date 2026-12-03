import { useEffect, useRef, useState, type FunctionComponent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Activity, ArrowRight, CalendarDays, ChevronLeft, Dices, type IconProps } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useDateLocale } from "@/lib/i18n-utils";

export interface AddTargetWeek {
  planId: string;
  weekNumber: number;
  name: string;
}

export type AddTarget = AddTargetWeek | { fresh: true };

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Le jour auquel on ajoute. */
  date: Date;
  /** Les sources qui couvrent ce jour ; la semaine neuve s'ajoute toujours. */
  targets: readonly AddTargetWeek[];
  onPick: (target: AddTarget) => void;
  onLog: () => void;
}

/**
 * Ajouter au jour choisi : une séance à faire, une activité faite, ou un
 * tirage. Un geste, un nom, le même dans tous les états du cockpit.
 *
 * Le choix ferme la feuille, et la suite ne s'ouvre qu'une fois la feuille
 * démontée, sa sortie jouée : deux panneaux ne se croisent jamais.
 */
export function TodayAddSheet({ open, onOpenChange, ...props }: Props) {
  const pending = useRef<(() => void) | null>(null);
  const then = (action: () => void) => {
    pending.current = action;
    onOpenChange(false);
  };
  const flush = () => {
    const action = pending.current;
    pending.current = null;
    action?.();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="zn-addsheet">
        <AddSteps {...props} then={then} onExit={flush} />
      </SheetContent>
    </Sheet>
  );
}

/* Monté avec le contenu de la feuille : l'étape repart de zéro à chaque
   ouverture, et son démontage dit que la sortie est finie. */
function AddSteps({
  date,
  targets,
  onPick,
  onLog,
  then,
  onExit,
}: Omit<Props, "open" | "onOpenChange"> & { then: (action: () => void) => void; onExit: () => void }) {
  const { t } = useTranslation("today");
  const locale = useDateLocale();
  const navigate = useNavigate();
  const [picking, setPicking] = useState(false);
  const exit = useRef(onExit);
  exit.current = onExit;
  useEffect(() => () => exit.current(), []);

  const day = date.toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "short" });

  return (
    <>
      <SheetHeader>
        <SheetTitle>{t("add.title", { day })}</SheetTitle>
        <SheetDescription>{t("add.help")}</SheetDescription>
      </SheetHeader>

      {picking ? (
        <>
          <Button type="button" variant="ghost" size="sm" className="zn-addsheet__back" onClick={() => setPicking(false)} autoFocus>
            <ChevronLeft size={16} />
            {t("add.back")}
          </Button>
          <p className="zn-kicker zn-kicker--xs">{t("add.into")}</p>
          <ul className="zn-addsheet__list">
            {targets.map((target) => (
              <li key={`${target.planId}:${target.weekNumber}`}>
                <Row title={target.name} onClick={() => then(() => onPick(target))} />
              </li>
            ))}
            <li>
              <Row title={t("add.newWeek")} onClick={() => then(() => onPick({ fresh: true }))} />
            </li>
          </ul>
        </>
      ) : (
        <ul className="zn-addsheet__list">
          <li>
            <Row icon={CalendarDays} title={t("add.session.title")} help={t("add.session.help")} onClick={() => setPicking(true)} />
          </li>
          <li>
            <Row icon={Activity} title={t("add.activity.title")} help={t("add.activity.help")} onClick={() => then(onLog)} />
          </li>
          <li>
            <Row icon={Dices} title={t("add.random.title")} help={t("add.random.help")} onClick={() => then(() => navigate("/library/draw"))} />
          </li>
        </ul>
      )}
    </>
  );
}

function Row({
  icon: Icon,
  title,
  help,
  onClick,
}: {
  icon?: FunctionComponent<IconProps>;
  title: string;
  help?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="zn-addsheet__row" onClick={onClick}>
      {Icon && (
        <span className="zn-addsheet__icon">
          <Icon size={20} />
        </span>
      )}
      <span className="zn-addsheet__text">
        <span className="zn-addsheet__title">{title}</span>
        {help && <span className="zn-addsheet__help">{help}</span>}
      </span>
      <ArrowRight size={16} />
    </button>
  );
}
