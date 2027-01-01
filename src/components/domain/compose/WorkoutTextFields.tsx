import { useEffect, useState } from "react";
import { LANGUAGES, LANGUAGE_CODES, parseLanguage } from "@/i18n/languages";
import type { WorkoutDetails } from "@/lib/customWorkout";
import { pickField, useLanguage } from "@/lib/i18n-utils";
import type { WorkoutTemplate } from "@/types";
import { useWords } from "./StepEditor";

interface Props {
  workout: WorkoutTemplate;
  details: WorkoutDetails;
  onChange: (details: WorkoutDetails) => void;
  onBlur?: () => void;
}

/** La langue de saisie peut changer sans changer celle de l'interface. */
export function WorkoutTextFields({ workout, details, onChange, onBlur }: Props) {
  const { c } = useWords();
  const lang = useLanguage();
  const [editing, setEditing] = useState(lang);
  useEffect(() => setEditing(lang), [lang]);

  const change = (field: keyof WorkoutDetails, value: string) =>
    onChange({ ...details, [field]: { ...details[field], [editing]: value } });
  const placeholder = (field: keyof WorkoutDetails) => (pickField(workout, field, editing) as string) || c(field);
  const fallback = Object.values(details).some((texts) => !texts[editing] && Object.values(texts).some(Boolean));

  return (
    <div className="zn-compose-text">
      <label className="zn-compose-language">
        {c("textLanguage")}
        <select className="zn-contrib-input" value={editing} onChange={(e) => setEditing(parseLanguage(e.target.value))}>
          {LANGUAGE_CODES.map((code) => <option key={code} value={code} lang={code}>{LANGUAGES[code].label}</option>)}
        </select>
      </label>
      <input className="zn-build__name" aria-label={c("name")} lang={editing} maxLength={60}
        placeholder={placeholder("name")} value={details.name[editing] ?? ""}
        onChange={(e) => change("name", e.target.value)} onBlur={onBlur}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) e.currentTarget.blur(); }} />
      <textarea className="zn-contrib-input" aria-label={c("description")} lang={editing} rows={2}
        placeholder={placeholder("description")} value={details.description[editing] ?? ""}
        onChange={(e) => change("description", e.target.value)} onBlur={onBlur} />
      {fallback && <p className="zn-body zn-body--sm">{c("textFallback")}</p>}
    </div>
  );
}
