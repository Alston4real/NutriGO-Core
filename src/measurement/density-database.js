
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

export function getFoodDensity(foodName) {
  const record = FOOD_DENSITY[foodName];
  if (!record) {
    throw new Error(`No density value found for: ${foodName}`);
  }
  if (!Number.isFinite(record.valueGPerCm3) || record.valueGPerCm3 <= 0) {
    throw new Error(`Invalid density value for: ${foodName}`);
  }
  return record.valueGPerCm3;
}

export function getFoodDensityRecord(foodName) {
  const record = FOOD_DENSITY[foodName];
  if (!record) return null;
  return {
    ...record,
    foodIdentifier: foodName,
    units: "g/cm3"
  };
}
