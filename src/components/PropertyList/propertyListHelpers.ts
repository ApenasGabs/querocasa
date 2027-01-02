/**
 * Returns responsive Tailwind grid classes with 4-col desktop, 2-col desktop split-screen,
 * and 1-col on mobile and tablet split-screen to avoid horizontal clipping.
 */
export function getPropertyGridClassName(showMap = false): string {
  if (showMap) {
    return "grid grid-cols-1 xl:grid-cols-2 gap-4 w-full";
  }
  return "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 w-full";
}
