
/**
 * NutriGO Food Density Database
 * Initial approximate density values.
 * Units: g/cm³
 *
 * These are prototype estimates, not verified
 * laboratory measurements.
 */

export const FOOD_DENSITY = Object.freeze({
  rice_cooked: { valueGPerCm3: 0.80, kind: "bulk", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 30 },
  chicken_cooked: { valueGPerCm3: 1.05, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  chicken_raw: { valueGPerCm3: 1.04, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  fish_cooked: { valueGPerCm3: 1.03, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  fish_raw: { valueGPerCm3: 1.02, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  egg_cooked: { valueGPerCm3: 1.03, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  cucumber: { valueGPerCm3: 0.96, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  tomato: { valueGPerCm3: 0.95, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  carrot: { valueGPerCm3: 1.04, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  potato_cooked: { valueGPerCm3: 1.08, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 30 },
  broccoli: { valueGPerCm3: 0.95, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 30 },
  lettuce: { valueGPerCm3: 0.25, kind: "bulk", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 35 },
  bread: { valueGPerCm3: 0.25, kind: "bulk", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 35 },
  noodles_cooked: { valueGPerCm3: 0.75, kind: "bulk", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 30 },
  shrimp_cooked: { valueGPerCm3: 1.05, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 },
  sausage: { valueGPerCm3: 1.00, kind: "intrinsic", status: "approximate", source: "NutriGO prototype estimate; not laboratory measured", uncertaintyPercent: 25 }
});

function getPreparationState(foodIdentifier) {
  if (foodIdentifier.endsWith("_cooked")) return "cooked";
  if (foodIdentifier.endsWith("_raw")) return "raw";
  return "unspecified";
}

export function getFoodDensity(foodName) {
  const record = Object.hasOwn(FOOD_DENSITY, foodName) ? FOOD_DENSITY[foodName] : null;
  if (!record) return null;
  if (!Number.isFinite(record.valueGPerCm3) || record.valueGPerCm3 <= 0) {
    throw new Error(`Invalid density value for: ${foodName}`);
  }
  return record.valueGPerCm3;
}

export function getFoodDensityRecord(foodName) {
  const record = Object.hasOwn(FOOD_DENSITY, foodName) ? FOOD_DENSITY[foodName] : null;
  if (!record) return null;
  return {
    ...record,
    foodIdentifier: foodName,
    foodDescription: foodName.replaceAll("_", " "),
    preparationState: getPreparationState(foodName),
    measurementType: record.kind,
    densityType: record.kind === "bulk" ? "bulk" : "intrinsic",
    units: "g/cm3",
    sourceName: "NutriGO prototype estimate",
    sourceReference: null,
    verificationStatus: "not_independently_verified"
  };
}
