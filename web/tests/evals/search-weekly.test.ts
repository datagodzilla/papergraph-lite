import { describe, expect, it } from "vitest";

import { mapWeeklyExit, WEEKLY_DIR } from "../../scripts/search-weekly";

describe("search-weekly exit mapping", () => {
  it("treats pass and incomplete as success", () => {
    expect(mapWeeklyExit(0)).toBe(0);
    expect(mapWeeklyExit(2)).toBe(0);
  });

  it("treats a threshold miss and invalid input as failure", () => {
    expect(mapWeeklyExit(1)).toBe(1);
    expect(mapWeeklyExit(3)).toBe(1);
  });

  it("writes into the weekly folder", () => {
    expect(WEEKLY_DIR).toBe("../eval/weekly");
  });
});
