
/**
 * NutriGO Food Nutrition Database
 * Values per 100g.
 *
 * Initial prototype values only.
 * Replace with verified food-composition data
 * before making real nutritional claims.
 */

const LEGACY_PROVENANCE = Object.freeze({
  status: "provisional",
  sourceName: "Legacy NutriGO prototype values",
  sourceUrl: "https://fdc.nal.usda.gov/",
  note: "Originally stored in this repository. These values have not been independently verified against a specific FoodData Central record.",
  basis: "per 100 g edible portion"
});

function record(values) {
  return Object.freeze({
    units: "g except calories (kcal)",
    per100g: Object.freeze(values),
    provenance: LEGACY_PROVENANCE
  });
}

export const FOOD_DATABASE = Object.freeze({
  rice_cooked: record({ calories: 130, protein: 2.7, carbohydrates: 28.2, fat: 0.3, fibre: 0.4 }),
  chicken_cooked: record({ calories: 165, protein: 31, carbohydrates: 0, fat: 3.6, fibre: 0 }),
  egg_cooked: record({ calories: 155, protein: 13, carbohydrates: 1.1, fat: 11, fibre: 0 }),
  cucumber: record({ calories: 15, protein: 0.7, carbohydrates: 3.6, fat: 0.1, fibre: 0.5 }),
  tomato: record({ calories: 18, protein: 0.9, carbohydrates: 3.9, fat: 0.2, fibre: 1.2 }),
  broccoli: record({ calories: 34, protein: 2.8, carbohydrates: 6.6, fat: 0.4, fibre: 2.6 }),
  potato_cooked: record({ calories: 87, protein: 1.9, carbohydrates: 20.1, fat: 0.1, fibre: 1.8 }),
  shrimp_cooked: record({ calories: 99, protein: 24, carbohydrates: 0.2, fat: 0.3, fibre: 0 })
});

export function getFoodNutrition(foodName) {
  const nutrition = FOOD_DATABASE[foodName];

  if (!nutrition) {
    throw new Error(
      `Nutrition data not found for: ${foodName}`
    );
  }

  return nutrition;
}
