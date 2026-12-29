import { FOOD_CLASSES, getFoodClass } from "../config/food-identifiers.js";
import { getFoodDensityRecord } from "./density-database.js";
import { getFoodNutritionForIngredient } from "../nutrition/food-database.js";
import { calculateNutrition } from "../nutrition/nutrition.js";
import { calculateMass } from "./mass.js";

const UNKNOWN_PREPARATION = "unknown";

export function createFoodMeasurement({
  ingredientId,
  volumeCm3 = null,
  volumeMethod = null,
  preparationState = UNKNOWN_PREPARATION
}) {
  if (!ingredientId) {
    return {
      volume: unavailable("Ingredient identity is not mapped."),
      mass: unavailable("Ingredient identity is not mapped."),
      nutrition: unavailable("Ingredient identity is not mapped.")
    };
  }
  if (!["unknown", "raw", "cooked", "unspecified"].includes(preparationState)) {
    throw new Error("Preparation state must be unknown, raw, cooked, or unspecified.");
  }
  if (volumeCm3 !== null && (!Number.isFinite(volumeCm3) || volumeCm3 <= 0)) {
    throw new Error("Volume must be positive when provided.");
  }

  const volume = volumeCm3 === null
    ? unavailable("Volume is unavailable; no height or thickness measurement was supplied.")
    : { value: volumeCm3, units: "cm3", status: "estimated", method: volumeMethod ?? "unspecified" };
  const densityRecord = preparationState !== UNKNOWN_PREPARATION
    ? getFoodDensityRecord(preparationState === "unspecified"
      ? ingredientId
      : `${ingredientId}_${preparationState}`)
    : null;
  const nutritionRecord = preparationState !== UNKNOWN_PREPARATION
    ? getFoodNutritionForIngredient(ingredientId, preparationState)
    : null;

  if (!volumeCm3 || !densityRecord) {
    const reason = !volumeCm3
      ? "Mass and nutrition are unavailable without a volume estimate."
      : "No matching density record is available for this preparation state.";
    return {
      volume,
      density: densityRecord ?? unavailable(reason),
      mass: unavailable(reason),
      nutrition: unavailable(reason)
    };
  }

  const massGrams = calculateMass(volumeCm3, densityRecord.valueGPerCm3);
  if (!nutritionRecord) {
    return {
      volume,
      density: densityRecord,
      mass: {
        value: massGrams,
        units: "g",
        status: "estimated",
        uncertaintyPercent: densityRecord.uncertaintyPercent
      },
      nutrition: unavailable("No nutrition record matches this ingredient and preparation state.")
    };
  }
  return {
    volume,
    density: densityRecord,
    mass: {
      value: massGrams,
      units: "g",
      status: "estimated",
      uncertaintyPercent: densityRecord.uncertaintyPercent
    },
    nutrition: {
      values: calculateNutrition(massGrams, nutritionRecord),
      foodIdentifier: nutritionRecord.foodIdentifier,
      units: nutritionRecord.units,
      basis: nutritionRecord.basis,
      status: "estimated",
      preparationState: nutritionRecord.preparationState,
      provenance: nutritionRecord.provenance,
      massBasis: "estimated"
    }
  };
}

function unavailable(reason) {
  return { value: null, status: "unavailable", reason };
}

export function createIngredientResult({
  detectionId,
  detection,
  mask,
  imageWidth,
  imageHeight,
  calibration = null,
  areaCm2 = null,
  volumeCm3 = null,
  volumeMethod = null,
  preparationState = UNKNOWN_PREPARATION
}) {
  if (!detection || !Number.isFinite(detection.confidence)) {
    throw new Error("A detection with a confidence score is required.");
  }
  if (
    ![detection.x, detection.y, detection.width, detection.height].every(Number.isFinite) ||
    detection.width <= 0 ||
    detection.height <= 0
  ) {
    throw new Error("A detection with positive original-image dimensions is required.");
  }
  if (!Number.isFinite(imageWidth) || !Number.isFinite(imageHeight) || imageWidth <= 0 || imageHeight <= 0) {
    throw new Error("Valid original image dimensions are required.");
  }
  const classMapping = getFoodClass(detection.className);
  const measurement = createFoodMeasurement({
    ingredientId: classMapping.ingredientId,
    volumeCm3,
    volumeMethod,
    preparationState
  });
  const warnings = [];
  if (!classMapping.ingredientId) warnings.push("No normalized food identifier is available.");
  if (preparationState === UNKNOWN_PREPARATION && classMapping.isFood) {
    warnings.push("Preparation state is unknown; no raw or cooked database record was selected.");
  }
  if (!calibration) warnings.push("No physical calibration was supplied; dimensions remain in image pixels.");
  if (measurement.volume.status === "unavailable") warnings.push(measurement.volume.reason);
  if (measurement.nutrition.status === "unavailable") warnings.push(measurement.nutrition.reason);

  return {
    detectionId: detectionId ?? null,
    originalModelClass: detection.className,
    foodIdentifier: classMapping.ingredientId,
    category: classMapping.category,
    isFood: classMapping.isFood,
    confidence: detection.confidence,
    segmentation: mask ? {
      mask: mask.mask ?? mask,
      width: mask.maskWidth ?? mask.width ?? null,
      height: mask.maskHeight ?? mask.height ?? null,
      coordinateSpace: mask.coordinateSpace ?? "model-prototype-pixels",
      modelToOriginalTransform: mask.modelToOriginalTransform ?? null,
      pixelCount: mask.maskPixelCount ?? null
    } : null,
    originalImage: { width: imageWidth, height: imageHeight, units: "px" },
    boundingBox: {
      x: detection.x,
      y: detection.y,
      width: detection.width,
      height: detection.height,
      units: detection.coordinateSpace ?? "px"
    },
    maskArea: {
      pixelCount: mask?.originalImagePixelCount ?? null,
      squareCentimetres: calibration && Number.isFinite(areaCm2)
        ? { value: areaCm2, status: "estimated", units: "cm2" }
        : unavailable("Calibrated mask area is unavailable.")
    },
    calibration: calibration
      ? { status: "user-provided-reference", ...calibration }
      : { status: "uncalibrated" },
    physicalDimensions: calibration ? {
      width: { value: detection.width * calibration.scaleMmPerPixel.horizontal / 10, units: "cm", status: "estimated" },
      height: { value: detection.height * calibration.scaleMmPerPixel.vertical / 10, units: "cm", status: "estimated" }
    } : unavailable("No physical calibration was supplied."),
    preparationState: {
      value: preparationState,
      status: preparationState === UNKNOWN_PREPARATION ? "unknown" : "user-specified",
      inferredByModel: false
    },
    measurement,
    measurementUncertainty: {
      status: "not_fully_quantified",
      massDensityUncertaintyPercent: measurement.mass.uncertaintyPercent ?? null,
      reasons: [
        "No validated segmentation or calibration error model is available.",
        "User-entered thickness uncertainty is not captured."
      ]
    },
    warnings
  };
}

export function calculateCombinedNutrition(ingredientResults) {
  if (!Array.isArray(ingredientResults)) throw new Error("Ingredient results must be an array.");
  const valid = ingredientResults.filter((item) =>
    item?.measurement?.nutrition?.status === "estimated" &&
    item.measurement.nutrition.values &&
    item.measurement.nutrition.foodIdentifier &&
    item.measurement.nutrition.preparationState !== UNKNOWN_PREPARATION &&
    item.measurement.nutrition.units &&
    item.measurement.mass?.status === "estimated" &&
    Number.isFinite(item.measurement.mass.value) &&
    item.measurement.mass.value > 0 &&
    Object.keys(item.measurement.nutrition.values).length > 0 &&
    Object.entries(item.measurement.nutrition.values).every(([nutrient, value]) =>
      Number.isFinite(value) && value >= 0 &&
      typeof item.measurement.nutrition.units[nutrient] === "string"
    )
  );
  const referenceUnits = valid[0]?.measurement.nutrition.units;
  const compatible = valid.filter((item) =>
    Object.entries(referenceUnits ?? {}).every(([nutrient, unit]) =>
      item.measurement.nutrition.units[nutrient] === unit
    ) &&
    Object.keys(item.measurement.nutrition.units).length === Object.keys(referenceUnits ?? {}).length
  );
  const excludedDetectionIds = ingredientResults
    .filter((item) => !compatible.includes(item))
    .map((item) => item?.detectionId ?? null);
  if (!compatible.length) {
    return {
      status: "unavailable",
      values: null,
      units: null,
      includedDetectionIds: [],
      excludedDetectionIds,
      reason: "No ingredient has both an estimated mass and a matching nutrition record."
    };
  }
  const values = {};
  for (const item of compatible) {
    for (const [nutrient, value] of Object.entries(item.measurement.nutrition.values)) {
      values[nutrient] = (values[nutrient] ?? 0) + value;
    }
  }
  for (const nutrient of Object.keys(values)) values[nutrient] = Number(values[nutrient].toFixed(2));
  return {
    status: "estimated",
    values,
    units: compatible[0].measurement.nutrition.units,
    includedDetectionIds: compatible.map((item) => item.detectionId),
    excludedDetectionIds
  };
}

export function measureFood(foodIdentifier, volumeCm3, options = {}) {
  const match = foodIdentifier.match(/^(.*)_(raw|cooked)$/);
  const ingredientId = match?.[1] ?? foodIdentifier;
  const preparationState = options.preparationState ?? match?.[2] ?? "unknown";
  if (!Object.hasOwn(FOOD_CLASSES, ingredientId) &&
      !Object.values(FOOD_CLASSES).some((entry) => entry.ingredientId === ingredientId)) {
    throw new Error(`Unknown food identifier: ${foodIdentifier}`);
  }
  const result = createFoodMeasurement({
    ingredientId,
    volumeCm3,
    volumeMethod: options.volumeMethod ?? "provided volume",
    preparationState
  });
  if (result.mass.status === "unavailable") {
    throw new Error(result.mass.reason);
  }
  return {
    food: foodIdentifier,
    volumeCm3,
    density: result.density,
    estimatedMassGrams: Number(result.mass.value.toFixed(2)),
    estimatedNutrition: result.nutrition.values ?? null,
    nutritionStatus: result.nutrition.status,
    limitation: "Results depend on estimated volume and provisional density/nutrition data; they are not validated measurements."
  };
}
