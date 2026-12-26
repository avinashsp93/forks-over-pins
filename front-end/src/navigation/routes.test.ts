import { describe, expect, it } from "vitest";
import { getTrainingPath, getTrainingView } from "./routes";

describe("training routes", () => {
  it.each([
    ["/checkmates", "checkmates"],
    ["/vision/who-guards-whom", "guarding"],
    ["/vision/arrange-what-you-saw", "arrange"],
    ["/vision/replicate-moves", "replicate"],
  ] as const)("resolves %s to %s", (path, view) => {
    expect(getTrainingView(path)).toBe(view);
    expect(getTrainingPath(view)).toBe(path);
  });

  it("accepts a trailing slash and falls back to checkmates for unknown paths", () => {
    expect(getTrainingView("/vision/arrange-what-you-saw/")).toBe("arrange");
    expect(getTrainingView("/unknown")).toBe("checkmates");
  });
});
