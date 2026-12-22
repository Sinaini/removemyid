import { describe, expect, it } from "vitest";
import { regionBoxes, regionFromCorners } from "./regions";

describe("regions", () => {
  it("accepts a drag in any direction and clamps it to the page", () => {
    expect(regionFromCorners({ x: 0.5, y: 0.5 }, { x: -0.2, y: 0.25 })).toEqual({ x: 0, y: 0.25, width: 0.5, height: 0.25 });
  });

  it("ignores a stray click", () => {
    expect(regionFromCorners({ x: 0.5, y: 0.5 }, { x: 0.501, y: 0.9 })).toBeNull();
  });

  it("covers every pixel the box touches, on its own page only", () => {
    const region = { id: "a", page: 2, x: 0.101, y: 0.101, width: 0.1, height: 0.1 };
    expect(regionBoxes([region], 2, 100, 100)).toEqual([{ x: 10, y: 10, width: 11, height: 11 }]);
    expect(regionBoxes([region], 1, 100, 100)).toEqual([]);
  });
});
