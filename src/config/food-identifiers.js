/**
 * Model labels identify ingredient classes only. Preparation state is a
 * separate user- or future-model-provided fact, never inferred here.
 */
export const MODEL_CLASS_NAMES = Object.freeze([
  "plate", "rice", "chicken", "cucumber", "egg", "bean_sprouts", "shrimp",
  "sausage", "noodles", "sauce", "pepper", "fish", "broccoli", "lettuce",
  "carrot", "tomato", "onion", "potato", "bread", "other_ingredients"
]);

const foodClass = (ingredientId, category, preparationStateRequired = true) => ({
  ingredientId,
  category,
  isFood: true,
  preparationStateRequired
});

export const FOOD_CLASSES = Object.freeze({
  plate: { ingredientId: null, category: "reference", isFood: false, preparationStateRequired: false },
  rice: foodClass("rice", "grain"),
  chicken: foodClass("chicken", "protein"),
  cucumber: foodClass("cucumber", "vegetable"),
  egg: foodClass("egg", "protein"),
  bean_sprouts: foodClass("bean_sprouts", "vegetable"),
  shrimp: foodClass("shrimp", "protein"),
  sausage: foodClass("sausage", "processed_protein"),
  noodles: foodClass("noodles", "grain"),
  sauce: foodClass("sauce", "condiment"),
  pepper: foodClass("pepper", "vegetable"),
  fish: foodClass("fish", "protein"),
  broccoli: foodClass("broccoli", "vegetable"),
  lettuce: foodClass("lettuce", "vegetable"),
  carrot: foodClass("carrot", "vegetable"),
  tomato: foodClass("tomato", "vegetable"),
  onion: foodClass("onion", "vegetable"),
  potato: foodClass("potato", "tuber"),
  bread: foodClass("bread", "grain"),
  other_ingredients: {
    ingredientId: null,
    category: "unknown",
    isFood: true,
    preparationStateRequired: true
  }
});

export const FOOD_CLASS_AUDIT = Object.freeze(Object.fromEntries(
  MODEL_CLASS_NAMES.map((modelLabel) => {
    const mapping = FOOD_CLASSES[modelLabel];
    return [modelLabel, Object.freeze({
      ...mapping,
      identityMapping: mapping.ingredientId ? "mapped" : "unavailable",
      preparationState: mapping.isFood ? "not-inferred" : "not-applicable",
      nutritionRecordAvailability: mapping.ingredientId ? "partial-provisional" : "unavailable",
      densityRecordAvailability: mapping.ingredientId ? "partial-provisional" : "unavailable",
      verification: mapping.ingredientId ? "not-independently-verified" : "not-applicable"
    })];
  })
));

export function getFoodClass(modelLabel) {
  return Object.hasOwn(FOOD_CLASSES, modelLabel) ? FOOD_CLASSES[modelLabel] : {
    ingredientId: null,
    category: "unknown",
    isFood: false,
    preparationStateRequired: true,
    unknown: true
  };
}

export function getFoodIdentifier(modelLabel) {
  return getFoodClass(modelLabel).ingredientId;
}
