import { getMealIds } from "./getMealIds";

import { defaultPlanner } from "../constants";
import type { Planner } from "../types";
const mockPlanner: Planner = {
  monday: {
    breakfast: new Set([1]),
    lunch: new Set([2]),
    dinner: new Set([3]),
  },
  tuesday: {
    breakfast: new Set([1]),
    lunch: new Set([5]),
    dinner: new Set([7]),
  },
  wednesday: {
    breakfast: new Set([2]),
    lunch: new Set([1]),
    dinner: new Set([5]),
  },
  thursday: {
    breakfast: new Set([11]),
    lunch: new Set([14]),
    dinner: new Set([9]),
  },
  friday: {
    breakfast: new Set([20]),
    lunch: new Set([]),
    dinner: new Set([14]),
  },
  saturday: {
    breakfast: new Set([]),
    lunch: new Set([]),
    dinner: new Set([]),
  },
  sunday: { breakfast: new Set([]), lunch: new Set([]), dinner: new Set([]) },
};
describe("getMealIds", () => {
  it("returns an empty array when passed an empty planner", () => {
    expect(getMealIds(defaultPlanner)).toEqual([]);
  });

  it("returns an array when passed a valid planner", () => {
    expect(getMealIds(mockPlanner)).toHaveLength(14);
  });
});
