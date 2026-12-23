import { useTranslation } from "react-i18next";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

interface LastChangePanelProps {
  label: string;
  at: string; // ISO datetime
  onUndo: () => void;
}

export function LastChangePanel({ label, at, onUndo }: LastChangePanelProps) {
  const { t } = useTranslation("plan");

  // Hide if older than 24h
  const ageMs = Date.now() - new Date(at).getTime();
  if (ageMs > 24 * 60 * 60 * 1000) return null;

  // Relative time
  const ageMin = Math.floor(ageMs / 60000);
  const timeAgo = ageMin < 1 ? t("lastChange.justNow")
    : ageMin < 60 ? t("lastChange.minutesAgo", { count: ageMin })
    : t("lastChange.hoursAgo", { count: Math.floor(ageMin / 60) });

  return (
    <Alert
      kind="info"
      title={label}
      className="zn-plast"
      action={
        <Button variant="outline" size="sm" onClick={onUndo}>
          {t("lastChange.undo")}
        </Button>
      }
    >
      {timeAgo}
    </Alert>
  );
}
