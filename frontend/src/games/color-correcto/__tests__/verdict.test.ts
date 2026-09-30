import { describe, expect, it } from "vitest";
import { verdictFor } from "../utils/verdict";

describe("verdictFor", () => {
  it.each([
    [10, "Ojo de halcón"],
    [9.6, "Ojo de halcón"],
    [9.59, "Casi perfecto"],
    [9, "Casi perfecto"],
    [8.99, "Muy cerca"],
    [8, "Muy cerca"],
    [7.99, "Bien encaminado"],
    [6.5, "Bien encaminado"],
    [6.49, "Te acordabas algo"],
    [4.5, "Te acordabas algo"],
    [4.49, "Ni cerca"],
    [0, "Ni cerca"],
  ])("%s → %s", (score, verdict) => {
    expect(verdictFor(score)).toBe(verdict);
  });
});
