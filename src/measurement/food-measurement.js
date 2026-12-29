
import { calculateMass } from "./mass.js";
import { getFoodDensityRecord } from "./density-database.js";
import { getFoodNutrition } from "../nutrition/food-database.js";
import { calculateNutrition } from "../nutrition/nutrition.js";

/**
 * Complete NutriGO food measurement pipeline.
 *
 * Input: food name and estimated volume in cm³.
 * Output: estimated mass and nutritional values.
 */

export function measureFood(foodName, volumeCm3) {
  if (!Number.isFinite(volumeCm3) || volumeCm3 <= 0) {
    throw new Error("Food volume must be greater than zero.");
  }

  const densityRecord = getFoodDensityRecord(foodName);
  if (!densityRecord) {
    throw new Error(`No density value found for: ${foodName}`);
  }
  const density = densityRecord.valueGPerCm3;

  const massGrams = calculateMass(
    volumeCm3,
    density
  );

  const nutritionPer100g = getFoodNutrition(foodName);

  const nutrition = calculateNutrition(
    massGrams,
    nutritionPer100g
  );

  return {
    food: foodName,
    volumeCm3,
    density: {
      valueGPerCm3: density,
      kind: densityRecord.kind,
      status: densityRecord.status,
      source: densityRecord.source,
      uncertaintyPercent: densityRecord.uncertaintyPercent
    },
    estimatedMassGrams: Number(massGrams.toFixed(2)),
    massUncertaintyPercent: densityRecord.uncertaintyPercent,
    estimatedNutrition: nutrition,
    limitation: "Volume and mass estimates are prototype approximations; raw RGB cannot establish height or perspective-correct area."
  };
}

