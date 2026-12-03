import { describe, expect, it } from "vitest";
import { salaryBand } from "./stats";

describe("salaryBand", () => {
  it("buckets the middle of the range by its order of magnitude", () => {
    expect(salaryBand(95_000, 100_000, "gbp")).toBe("GBP 90k–100k");
    expect(salaryBand(2_000_000, 2_800_000, "RUB")).toBe("RUB 2M–3M");
    expect(salaryBand(72_000, 86_000, "EUR")).toBe("EUR 70k–80k");
  });

  it("returns Unknown for empty ranges", () => {
    expect(salaryBand(0, 0, "USD")).toBe("Unknown");
  });
});
