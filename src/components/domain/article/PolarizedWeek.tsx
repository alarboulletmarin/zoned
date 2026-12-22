import { useTranslation } from "react-i18next";
import { formatDurationMinutes } from "@/components/visualization";
import { LANGUAGES } from "@/i18n/languages";
import { useLanguage } from "@/lib/i18n-utils";

/** Monday first, in minutes. 0 is a rest day. */
const WEEK = [0, 50, 45, 40, 0, 45, 90];
/** Tuesday, the one hard session. */
const HARD_DAY = 1;

const PLOT = 160;
const BASE = 188;

/**
 * The 80/20 week: five sessions, four of them easy.
 *
 * No viewBox on purpose: x is in percent and y in pixels, so the bars take the
 * width they are given while the figures keep their size on a phone.
 */
export function PolarizedWeek() {
  const { t } = useTranslation("content");
  const { hreflang } = LANGUAGES[useLanguage()];

  const easyDays = WEEK.filter((min, i) => min > 0 && i !== HARD_DAY);
  const easyTime = formatDurationMinutes(easyDays.reduce((a, b) => a + b, 0));
  const hardTime = formatDurationMinutes(WEEK[HARD_DAY]);
  const step = 100 / WEEK.length;
  const longest = Math.max(...WEEK);

  return (
    <figure className="zn-sheetfig">
      <figcaption>
        <span className="zn-sheetfig__title">{t("article.polarizedWeek.title")}</span>
        <span className="zn-sheetfig__caption">{t("article.polarizedWeek.caption")}</span>
      </figcaption>
      <svg
        className="zn-sheetfig__plot"
        width="100%"
        height={BASE + 28}
        role="img"
        aria-label={t("article.polarizedWeek.aria", { easy: easyDays.length, easyTime, hard: 1, hardTime })}
      >
        {WEEK.map((min, i) => {
          const height = (min / longest) * PLOT;
          const middle = `${(i + 0.5) * step}%`;
          // 1 June 2026 is a Monday. Noon UTC keeps the day the same everywhere.
          const day = new Date(Date.UTC(2026, 5, 1 + i, 12)).toLocaleDateString(hreflang, {
            weekday: "narrow",
            timeZone: "UTC",
          });
          return (
            <g key={i}>
              {min > 0 && (
                <>
                  <rect
                    x={`${i * step + 1.5}%`}
                    y={BASE - height}
                    width={`${step - 3}%`}
                    height={height}
                    rx={6}
                    className="zn-sheetfig__bar"
                    data-hard={i === HARD_DAY || undefined}
                  />
                  <text x={middle} y={BASE - height - 8} className="zn-sheetfig__value">
                    {min}
                  </text>
                </>
              )}
              <text x={middle} y={BASE + 22} className="zn-sheetfig__day">
                {day}
              </text>
            </g>
          );
        })}
        <line x1="0" x2="100%" y1={BASE} y2={BASE} className="zn-sheetfig__base" />
      </svg>
      <ul className="zn-sheetfig__legend">
        <li>
          <i className="zn-sheetfig__key" />
          {t("article.polarizedWeek.easy")}, {easyTime}
        </li>
        <li>
          <i className="zn-sheetfig__key" data-hard="true" />
          {t("article.polarizedWeek.hard")}, {hardTime}
        </li>
      </ul>
    </figure>
  );
}
