import Suggest from "@/assets/pictos/suggest.svg?react";
import {
  Book,
  BookOpen,
  Brain,
  Calculator,
  Coffee,
  Droplets,
  FlaskConical,
  Flag,
  Lightbulb,
  Mountain,
  Target,
  Utensils,
  Watch,
  Zap,
} from "@/components/icons";
import { pictogram } from "./pictogram";

/**
 * Point pictograms for content and concepts (not UI controls). Each is the
 * icon that took the pictogram over (#327): same drawing from 20px up, and
 * under 20px its small drawing, without the dot. `suggest` has no icon.
 */
export const FinishIcon = Flag;
export const GlossaryIcon = Book;
export const ScienceIcon = FlaskConical;
export const MindIcon = Brain;
export const TipIcon = Lightbulb;
export const CaffeineIcon = Coffee;
export const WaterIcon = Droplets;
export const FoodIcon = Utensils;
export const GoalIcon = Target;
export const EffortIcon = Zap;
export const WatchIcon = Watch;
export const SuggestIcon = pictogram(Suggest);
export const ArticleIcon = BookOpen;
export const CalculatorIcon = Calculator;
export const TrailIcon = Mountain;
