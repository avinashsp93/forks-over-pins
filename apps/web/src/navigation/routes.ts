export type TrainingView =
  | "checkmates"
  | "guarding"
  | "arrange"
  | "replicate";

export const TRAINING_ROUTES: Record<TrainingView, string> = {
  checkmates: "/checkmates",
  guarding: "/vision/who-guards-whom",
  arrange: "/vision/arrange-what-you-saw",
  replicate: "/vision/replicate-moves",
};

const ROUTE_VIEWS = Object.entries(TRAINING_ROUTES) as [
  TrainingView,
  string,
][];

export function getTrainingView(pathname: string): TrainingView {
  const normalizedPath =
    pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;

  return (
    ROUTE_VIEWS.find(([, path]) => path === normalizedPath)?.[0] ??
    "checkmates"
  );
}

export function getTrainingPath(view: TrainingView): string {
  return TRAINING_ROUTES[view];
}
