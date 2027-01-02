import { describe, expect, it } from "vitest";
import { getPropertyGridClassName } from "./propertyListHelpers";

describe("getPropertyGridClassName", () => {
  it("uses 4 columns on xl desktop, 2 on tablet, and 1 on mobile when map is hidden", () => {
    const classes = getPropertyGridClassName(false);
    expect(classes).toContain("grid-cols-1");
    expect(classes).toContain("md:grid-cols-2");
    expect(classes).toContain("lg:grid-cols-3");
    expect(classes).toContain("xl:grid-cols-4");
    expect(classes).toContain("gap-4");
  });

  it("uses 2 columns on desktop xl and 1 column on tablet/mobile when map split-screen is visible", () => {
    const classes = getPropertyGridClassName(true);
    expect(classes).toContain("grid-cols-1");
    expect(classes).toContain("xl:grid-cols-2");
    expect(classes).not.toContain("md:grid-cols-2");
    expect(classes).not.toContain("xl:grid-cols-4");
    expect(classes).toContain("gap-4");
  });
});
