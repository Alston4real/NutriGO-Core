
/**
 * NutriGO Nutrition Calculator
 *
 * Calculates nutritional values from:
 * 1. Estimated food mass in grams
 * 2. A matching nutrition record per 100 g, with provenance carried by caller
 */

export function calculateNutrition(
  massGrams,
  nutritionPer100g
) {
  if (
    !Number.isFinite(massGrams) ||
    massGrams < 0 ||
    !nutritionPer100g ||
    typeof nutritionPer100g !== "object"
  ) {
    throw new Error("Invalid nutrition input.");
  }

  const result = {};
  const per100g =
    nutritionPer100g.per100g ??
    nutritionPer100g;
  if (!Object.keys(per100g).length) {
    throw new Error("Nutrition record must contain at least one nutrient.");
  }

  for (const [nutrient, value] of Object.entries(per100g)) {
    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Invalid value for ${nutrient}.`);
    }

    result[nutrient] = Number(
      (value * massGrams / 100).toFixed(2)
    );
  }

  return result;
}
