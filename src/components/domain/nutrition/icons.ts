import {
  Clock,
  HeartPulse,
  Pill,
  Calendar,
  Wheat,
  Sun,
  Leaf,
  AlertTriangle,
  Activity,
  Shield,
  Moon,
  Flame,
  Snowflake,
} from "@/components/icons";
import type { IconProps } from "@/components/icons";
import type { NutritionIconName } from "@/data/nutrition/types";

import { FoodIcon, CaffeineIcon, WaterIcon, FinishIcon, EffortIcon, MindIcon, TipIcon, SuggestIcon, TrailIcon } from "@/components/domain/ConceptIcon";

export const NUTRITION_ICONS: Record<NutritionIconName, React.ComponentType<IconProps>> = {
  Utensils: FoodIcon,
  Coffee: CaffeineIcon,
  Droplets: WaterIcon,
  Flag: FinishIcon,
  Clock,
  Zap: EffortIcon,
  HeartPulse,
  Pill,
  Calendar,
  Wheat,
  Sun,
  Leaf,
  AlertTriangle,
  Sparkles: SuggestIcon,
  Activity,
  Brain: MindIcon,
  Shield,
  Moon,
  Lightbulb: TipIcon,
  Flame,
  Snowflake,
  Mountain: TrailIcon,
};
