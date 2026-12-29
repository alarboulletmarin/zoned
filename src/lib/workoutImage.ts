/** Resolve a share card using the images present in public/ at build time. */
export function workoutImage(id: string, availablePaths: readonly string[]): string {
  const card = `og/workout/${id}.png`;
  return availablePaths.some((path) => path === card || path === `/public/${card}`)
    ? card
    : "og-library.png";
}
