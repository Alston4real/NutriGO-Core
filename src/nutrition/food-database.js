
/**
 * NutriGO Food Nutrition Database
 * Values per 100g.
 *
 * Initial prototype values only.
 * Replace with verified food-composition data
 * before making real nutritional claims.
 */

function record(foodIdentifier, values) {
  const preparationState = foodIdentifier.endsWith("_cooked")
    ? "cooked"
    : foodIdentifier.endsWith("_raw")
      ? "raw"
      : "unspecified";
  return Object.freeze({
    foodIdentifier,
    foodDescription: foodIdentifier.replaceAll("_", " "),
    preparationState,
    basis: "per 100 g edible portion",
    units: Object.freeze({
      calories: "kcal",
      protein: "g",
      carbohydrates: "g",
      fat: "g",
      fibre: "g"
    }),
    per100g: Object.freeze(values),
    provenance: Object.freeze({
      status: "provisional",
      verificationStatus: "not_independently_verified",
      sourceName: "Legacy NutriGO prototype values",
      sourceUrl: "https://fdc.nal.usda.gov/",
      sourceIdentifier: null,
      note: "Values were already present in the repository; they have not been verified against a specific food-composition record."
    })
  });
}

export const FOOD_DATABASE = Object.freeze({
  rice_cooked: record("rice_cooked", { calories: 130, protein: 2.7, carbohydrates: 28.2, fat: 0.3, fibre: 0.4 }),
  chicken_cooked: record("chicken_cooked", { calories: 165, protein: 31, carbohydrates: 0, fat: 3.6, fibre: 0 }),
  egg_cooked: record("egg_cooked", { calories: 155, protein: 13, carbohydrates: 1.1, fat: 11, fibre: 0 }),
  cucumber: record("cucumber", { calories: 15, protein: 0.7, carbohydrates: 3.6, fat: 0.1, fibre: 0.5 }),
  tomato: record("tomato", { calories: 18, protein: 0.9, carbohydrates: 3.9, fat: 0.2, fibre: 1.2 }),
  broccoli: record("broccoli", { calories: 34, protein: 2.8, carbohydrates: 6.6, fat: 0.4, fibre: 2.6 }),
  potato_cooked: record("potato_cooked", { calories: 87, protein: 1.9, carbohydrates: 20.1, fat: 0.1, fibre: 1.8 }),
  shrimp_cooked: record("shrimp_cooked", { calories: 99, protein: 24, carbohydrates: 0.2, fat: 0.3, fibre: 0 })
});

export function getFoodNutrition(foodName) {
  return Object.hasOwn(FOOD_DATABASE, foodName) ? FOOD_DATABASE[foodName] : null;
}

export function getFoodNutritionForIngredient(ingredientId, preparationState) {
  if (!ingredientId || !["raw", "cooked", "unspecified"].includes(preparationState)) {
    return null;
  }
  const record = Object.values(FOOD_DATABASE).find((entry) =>
    entry.foodIdentifier === ingredientId ||
    entry.foodIdentifier === `${ingredientId}_${preparationState}`
  );
  return record?.preparationState === preparationState ? record : null;
}
