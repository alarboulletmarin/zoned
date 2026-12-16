import Finish from "@/assets/pictos/finish.svg?react";
import Glossary from "@/assets/pictos/glossary.svg?react";
import Science from "@/assets/pictos/science.svg?react";
import Mind from "@/assets/pictos/mind.svg?react";
import Tip from "@/assets/pictos/tip.svg?react";
import Caffeine from "@/assets/pictos/caffeine.svg?react";
import Water from "@/assets/pictos/water.svg?react";
import Food from "@/assets/pictos/food.svg?react";
import Goal from "@/assets/pictos/goal.svg?react";
import Effort from "@/assets/pictos/effort.svg?react";
import Watch from "@/assets/pictos/watch.svg?react";
import Suggest from "@/assets/pictos/suggest.svg?react";
import Learn from "@/assets/pictos/learn.svg?react";
import Calculators from "@/assets/pictos/calculators.svg?react";
import Trail from "@/assets/pictos/trail.svg?react";
import { pictogram } from "./pictogram";

/**
 * Point pictograms for content and concepts (not UI controls). Each takes the
 * same props as a Material icon, so a call site swaps the import only. Use
 * them from 20px up: below that the dot and the reserves close.
 */
export const FinishIcon = pictogram(Finish);
export const GlossaryIcon = pictogram(Glossary);
export const ScienceIcon = pictogram(Science);
export const MindIcon = pictogram(Mind);
export const TipIcon = pictogram(Tip);
export const CaffeineIcon = pictogram(Caffeine);
export const WaterIcon = pictogram(Water);
export const FoodIcon = pictogram(Food);
export const GoalIcon = pictogram(Goal);
export const EffortIcon = pictogram(Effort);
export const WatchIcon = pictogram(Watch);
export const SuggestIcon = pictogram(Suggest);
export const ArticleIcon = pictogram(Learn);
export const CalculatorIcon = pictogram(Calculators);
export const TrailIcon = pictogram(Trail);
