export const COOKING_PROCESS_STATUS = Object.freeze({
  water_absorption: "not_implemented",
  water_evaporation: "not_implemented",
  fat_absorption: "not_implemented",
  fat_loss: "not_implemented",
  nutrient_degradation: "not_implemented",
  nutrient_retention: "not_implemented",
  edible_mass_change: "not_implemented",
  nutrient_transfer_to_liquid: "not_implemented"
});

export function createCookingScienceReport({ originalMassGrams, cookedMassGrams, originalNutrition, cookedNutrition }) {
  if ([originalMassGrams, cookedMassGrams].some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Invalid cooking mass.");
  }
  if (!originalNutrition || !cookedNutrition) {
    throw new Error("Both raw and cooked nutrition records are required.");
  }

  const concentrationChanges = {};
  for (const nutrient of new Set([...Object.keys(originalNutrition), ...Object.keys(cookedNutrition)])) {
    const before = originalNutrition[nutrient] ?? null;
    const after = cookedNutrition[nutrient] ?? null;
    concentrationChanges[nutrient] = {
      beforePer100g: before,
      afterPer100g: after,
      differencePer100g:
        before !== null && after !== null ? Number((after - before).toFixed(4)) : null
    };
  }

  return {
    implemented: false,
    massChangePercent:
      originalMassGrams > 0
        ? Number((((cookedMassGrams - originalMassGrams) / originalMassGrams) * 100).toFixed(2))
        : null,
    concentrationChanges,
    processStatus: COOKING_PROCESS_STATUS,
    limitation:
      "Moisture loss can increase nutrient concentration per 100 g without increasing total nutrient mass. Experimental cooking-transfer and retention data are required."
  };
}
