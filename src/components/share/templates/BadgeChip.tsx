/**
 * BadgeChip, 480×480. Bold solid-colour chip with zone tag + duration,
 * borders like a luggage tag. Reads instantly as a sticker.
 */

import { usePickLang } from "@/lib/i18n-utils";
import { formatDurationMinutes } from "@/components/visualization";
import { getWorkoutHero } from "@/lib/export/workoutHero";
import { BrandMark, BgLayer, ZONE_HEX, useCardWord } from "./_shared";
import type { ShareTemplateProps } from "../shareTemplates";

const W = 480;
const H = 480;

export function BadgeChip({ workout, transparent }: ShareTemplateProps) {
  const word = useCardWord();
  const pickLang = usePickLang();
  const hero = getWorkoutHero(workout);
  const zoneLabel = pickLang(hero.zoneMeta, "label");
  const zoneHex = ZONE_HEX[hero.dominantZone];

  // Adaptive size, at 88px the wider zone labels ("Récupération",
  // "Endurance", "Threshold") overflow the 392px content area. Tier by
  // character count so the chip stays bold without clipping.
  const labelLen = zoneLabel.length;
  const labelSize =
    labelLen <= 6 ? 88 : labelLen <= 9 ? 68 : labelLen <= 11 ? 58 : 50;

  return (
    <div
      data-share-template
      data-transparent={transparent ? "true" : undefined}
      style={{
        width: W,
        height: H,
        position: "relative",
        overflow: "hidden",
        fontFamily: "Space Grotesk, system-ui, sans-serif",
      }}
    >
      <BgLayer />

      {/* The coloured block IS the visual, not tagged `data-bg-layer` so
          the transparent toggle does NOT hide it (only the editorial bg
          drops out, leaving the chip alone over the user's photo). */}
      <div
        style={{
          position: "absolute",
          inset: 20,
          background: zoneHex,
          border: "4px solid #0f172a",
          borderRadius: 28,
          boxShadow: "8px 8px 0 #0f172a",
        }}
      />

      <div
        style={{
          position: "relative",
          zIndex: 1,
          width: "100%",
          height: "100%",
          padding: 44,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <BrandMark height={26} color="rgba(255,255,255,0.92)" dot="#ffffff" />
          <span
            style={{
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: "0.28em",
              color: "rgba(255,255,255,0.85)",
            }}
          >
            {workout.id}
          </span>
        </div>

        <div>
          <div
            style={{
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 12,
              fontWeight: 800,
              letterSpacing: "0.32em",
              color: "rgba(255,255,255,0.7)",
              textTransform: "uppercase",
            }}
          >
            {word("trained")} · {word("zone")} {hero.dominantZone}
          </div>
          <div
            style={{
              fontSize: labelSize,
              fontWeight: 900,
              letterSpacing: "-0.04em",
              lineHeight: 0.92,
              marginTop: 6,
              overflowWrap: "break-word",
              wordBreak: "break-word",
            }}
          >
            {zoneLabel}
          </div>
          <div
            style={{
              marginTop: 14,
              paddingTop: 14,
              borderTop: "3px solid rgba(255,255,255,0.45)",
              display: "flex",
              justifyContent: "space-between",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 22,
              fontWeight: 800,
              letterSpacing: "0.06em",
            }}
          >
            <span>{formatDurationMinutes(hero.durationMin)}</span>
            <span>RPE {hero.rpe}/10</span>
          </div>
        </div>
      </div>
    </div>
  );
}
