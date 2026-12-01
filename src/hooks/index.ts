export { useFavorites, useIsFavorite, useFavoriteIds, FavoritesProvider } from "./useFavorites";
export { useKeyboardShortcuts } from "./useKeyboardShortcuts";
export {
  useWorkouts,
  useWorkout,
  useCategoryWorkouts,
  useRelatedWorkouts,
  useFilteredWorkouts,
} from "./useWorkouts";
// useTips stays out of the barrel: the shell imports it and would carry the tips to every page.
export { usePWA } from "./usePWA";
export { useTheme, ThemeProvider } from "./useTheme";

// NOTE: useArticles and useGlossary are NOT exported here to avoid
// pulling their data into the main bundle. Import them directly:
// import { useArticle } from "@/hooks/useArticles";
// import { useGlossary } from "@/hooks/useGlossary";
