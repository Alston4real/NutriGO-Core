/**
 * Central food identifier and model-label mapping.
 *
 * Model labels are stable UI/model identifiers. Nutrition and density databases
 * use the food identifiers below, not display labels.
 */

export const MODEL_CLASS_NAMES = Object.freeze([
  "plate",
  "rice",
  "chicken",
  "cucumber",
  "egg",
  "bean_sprouts",
  "shrimp",
  "sausage",
  "noodles",
  "sauce",
  "pepper",
  "fish",
  "broccoli",
  "lettuce",
  "carrot",
  "tomato",
  "onion",
  "potato",
  "bread",
  "other_ingredients"
]);

export const FOOD_CLASSES = Object.freeze({
  plate: {
    identifier: null,
    category: "reference",
    preparation: null,
    unknown: false
  },
  rice: {
    identifier: "rice_cooked",
    category: "grain",
    preparation: "cooked",
    unknown: false
  },
  chicken: {
    identifier: "chicken_cooked",
    category: "protein",
    preparation: null,
    unknown: false
  },
  cucumber: {
    identifier: "cucumber",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  egg: {
    identifier: "egg_cooked",
    category: "protein",
    preparation: "cooked",
    unknown: false
  },
  bean_sprouts: {
    identifier: "bean_sprouts",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  shrimp: {
    identifier: "shrimp_cooked",
    category: "protein",
    preparation: "cooked",
    unknown: false
  },
  sausage: {
    identifier: "sausage",
    category: "processed_protein",
    preparation: null,
    unknown: false
  },
  noodles: {
    identifier: "noodles_cooked",
    category: "grain",
    preparation: "cooked",
    unknown: false
  },
  sauce: {
    identifier: "sauce",
    category: "condiment",
    preparation: null,
    unknown: false
  },
  pepper: {
    identifier: "pepper",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  fish: {
    identifier: "fish_cooked",
    category: "protein",
    preparation: null,
    unknown: false
  },
  broccoli: {
    identifier: "broccoli",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  lettuce: {
    identifier: "lettuce",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  carrot: {
    identifier: "carrot",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  tomato: {
    identifier: "tomato",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  onion: {
    identifier: "onion",
    category: "vegetable",
    preparation: null,
    unknown: false
  },
  potato: {
    identifier: "potato_cooked",
    category: "tuber",
    preparation: "cooked",
    unknown: false
  },
  bread: {
    identifier: "bread",
    category: "grain",
    preparation: "cooked",
    unknown: false
  },
  other_ingredients: {
    identifier: null,
    category: "unknown",
    preparation: null,
    unknown: true
  }
});

export function getFoodClass(modelLabel) {
  return FOOD_CLASSES[modelLabel] ?? {
    identifier: null,
    category: "unknown",
    preparation: null,
    unknown: true
  };
}

export function getFoodIdentifier(modelLabel) {
  return getFoodClass(modelLabel).identifier;
}
