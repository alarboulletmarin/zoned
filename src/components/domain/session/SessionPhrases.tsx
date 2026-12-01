import { useTranslation } from "react-i18next";
import { formatDurationMinutes } from "@/components/visualization/transforms";
import { useIsEnglish } from "@/lib/i18n-utils";
import { sessionText } from "@/lib/sessionText";
import type { WorkoutTemplate, ZoneRange } from "@/types";

/** La vue Texte : les phases de la séance en phrases (`lib/sessionText.ts`). */
export function SessionPhrases({ workout, userZones }: { workout: WorkoutTemplate; userZones?: ZoneRange[] }) {
  const { t } = useTranslation("session");
  const isEn = useIsEnglish();
  const phases = sessionText(workout, { lang: isEn ? "en" : "fr", userZones });

  return (
    <div className="zn-sphrases">
      {phases.map((phase) => (
        <div key={phase.key}>
          <h3 className="zn-sphrases__title">
            {t(`structure.${phase.key}`)}
            {phase.seconds > 0 && (
              <span className="zn-sphrases__dur"> · {formatDurationMinutes(phase.seconds / 60)}</span>
            )}
          </h3>
          {phase.sentences.map((sentence, index) => (
            <p key={index}>
              {sentence.strong && <strong>{sentence.strong}</strong>}
              {sentence.text}
            </p>
          ))}
        </div>
      ))}
    </div>
  );
}
