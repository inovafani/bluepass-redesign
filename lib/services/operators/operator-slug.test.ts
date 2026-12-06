import { describe, expect, it } from "vitest";
import { slugifyOperatorName } from "@/lib/services/operators/operator-slug";

// Pure only: ensureOperatorSlug writes to the database and is exercised on staging.
describe("slugifyOperatorName", () => {
  it("makes a plain, lowercase address from the business name", () => {
    expect(slugifyOperatorName("Dummy Marine Tours (test)")).toBe("dummy-marine-tours-test");
    expect(slugifyOperatorName("  Reef & Rainforest  Co. ")).toBe("reef-rainforest-co");
  });

  it("never returns an empty address", () => {
    expect(slugifyOperatorName("")).toBe("operator");
    expect(slugifyOperatorName(null)).toBe("operator");
    expect(slugifyOperatorName("???")).toBe("operator");
  });

  it("keeps it to a sensible length without a trailing dash", () => {
    const slug = slugifyOperatorName("A".repeat(59) + " b c d e f");
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith("-")).toBe(false);
  });
});
