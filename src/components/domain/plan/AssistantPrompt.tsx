import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Copy } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useExampleToday } from "@/hooks/useExampleToday";
import { useDateLocale } from "@/lib/i18n-utils";
import { addDaysToDate, defaultPlanStart } from "@/lib/planDates";

/** The Sunday closing a 16 week plan started next Monday: inside a half's recommended range. */
const EXAMPLE_PLAN_WEEKS = 16;

interface AssistantPromptProps {
  /** `outline` where the screen already has its one filled button. */
  variant?: "default" | "outline";
  /** Off on /agents itself. */
  howLink?: boolean;
}

/**
 * The door for a runner who asks an assistant: one message to copy, with the
 * parts to change in brackets. The tested wording is kept in docs/agent-api.md.
 */
export function AssistantPrompt({ variant = "default", howLink = true }: AssistantPromptProps) {
  const { t } = useTranslation("plan");
  const dateLocale = useDateLocale();
  const today = useExampleToday();
  const raceDay = addDaysToDate(defaultPlanStart(today), EXAMPLE_PLAN_WEEKS * 7 - 1);
  const date = new Date(`${raceDay}T12:00:00`).toLocaleDateString(dateLocale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const message = t("assistant.message", { date });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      toast.success(t("assistant.copied"));
    } catch (err) {
      toast.failure(t("assistant.copyFailed"), err);
    }
  };

  return (
    <section className="zn-aiprompt" aria-labelledby="zn-aiprompt-title">
      <h2 id="zn-aiprompt-title" className="zn-aiprompt__title">
        {t("assistant.title")}
      </h2>
      <p className="zn-aiprompt__lead">{t("assistant.lead")}</p>
      <p className="zn-aiprompt__message">{message}</p>
      <div className="zn-aiprompt__actions">
        <Button variant={variant} onClick={copy}>
          <Copy />
          {t("assistant.copy")}
        </Button>
        {howLink && (
          <Button variant="outline" asChild>
            <Link to="/agents">{t("assistant.how")}</Link>
          </Button>
        )}
      </div>
      <p className="zn-aiprompt__note">{t("assistant.note", { add: t("import.add") })}</p>
    </section>
  );
}
