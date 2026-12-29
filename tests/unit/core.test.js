import test from "node:test";
import assert from "node:assert/strict";

import {
  FOOD_CLASS_AUDIT,
  FOOD_CLASSES,
  MODEL_CLASS_NAMES,
  getFoodClass,
  getFoodIdentifier
} from "../../src/config/food-identifiers.js";
import { createBinaryMask, createObjectMaskRecord, countMaskPixels } from "../../src/inference/object-masks.js";
import { decodeDetectionTensor, validatePrototypeTensor } from "../../src/inference/detection-decoding.js";
import { processDetections, applyNMS, calculateIoU } from "../../src/inference/postprocessing.js";
import { validateImageInput } from "../../src/inference/image-validation.js";
import {
  calculateAreaCm2,
  calculatePixelScale,
  calculateReferenceScale,
  createPlateCalibration,
  letterboxTransform,
  pixelsToCentimetres,
  transformBoxToOriginal
} from "../../src/measurement/calibration.js";
import { calculateMaskArea, createObjectMeasurement } from "../../src/measurement/object-measurements.js";
import { calculateEllipsoidVolume, calculateMoundVolume, calculateFlatFoodVolume } from "../../src/measurement/volume.js";
import { calculateMass } from "../../src/measurement/mass.js";
import { getFoodDensity, getFoodDensityRecord } from "../../src/measurement/density-database.js";
import { calculateCombinedNutrition, createIngredientResult, measureFood } from "../../src/measurement/food-measurement.js";
import { getFoodNutrition, getFoodNutritionForIngredient } from "../../src/nutrition/food-database.js";
import { calculateNutrition } from "../../src/nutrition/nutrition.js";
import { createCookingScienceReport } from "../../src/cooking/cooking-science.js";

test("all 20 model labels have an explicit identity and data audit status", () => {
  assert.equal(MODEL_CLASS_NAMES.length, 20);
  assert.deepEqual(Object.keys(FOOD_CLASSES).sort(), [...MODEL_CLASS_NAMES].sort());
  assert.deepEqual(Object.keys(FOOD_CLASS_AUDIT).sort(), [...MODEL_CLASS_NAMES].sort());
  assert.equal(getFoodIdentifier("rice"), "rice");
  assert.equal(getFoodClass("plate").isFood, false);
  assert.equal(getFoodIdentifier("other_ingredients"), null);
  assert.equal(getFoodClass("unmapped").ingredientId, null);
  assert.equal(getFoodClass("toString").ingredientId, null);
});

test("binary mask thresholding preserves an independent compact mask", () => {
  const mask = createBinaryMask([0.9, 0.49, 0.5, 0.1], 2, 2);
  assert.deepEqual([...mask], [1, 0, 1, 0]);
  assert.equal(countMaskPixels(mask), 2);
  assert.equal(countMaskPixels(createBinaryMask([0, 0], 1, 2)), 0);
  const firstRecord = createObjectMaskRecord({ className: "rice", confidence: 0.8 }, [1, 0], 2, 1);
  const secondRecord = createObjectMaskRecord({ className: "rice", confidence: 0.7 }, [0, 1], 2, 1);
  assert.notEqual(firstRecord.mask, secondRecord.mask);
  assert.equal(firstRecord.maskPixelCount, 1);
  assert.equal(secondRecord.maskPixelCount, 1);
  assert.throws(() => createBinaryMask([1], 0, 1), /dimensions/);
});

test("detection decoding validates shapes and supports feature-major tensors", () => {
  const featureMajor = new Float32Array(4 + 2 + 2);
  featureMajor.set([10, 20, 8, 6, 0.9, 0.1, 0.4, -0.5]);
  const decoded = decodeDetectionTensor(
    { dims: [1, 8, 1], data: featureMajor },
    ["rice", "chicken"],
    { maskCoefficientCount: 2 }
  );
  const candidates = decoded.candidates;
  assert.equal(decoded.statistics.tensorCandidates, 1);
  assert.equal(candidates.length, 1);
  assert.equal(candidates[0].className, "rice");
  assert.ok(Math.abs(candidates[0].maskCoefficients[0] - 0.4) < 1e-6);
  assert.equal(candidates[0].maskCoefficients[1], -0.5);
  assert.throws(() => decodeDetectionTensor({ dims: [1, 4, 1], data: new Float32Array(4) }, ["rice"]), /shape/);
  const invalidCandidate = decodeDetectionTensor({
    dims: [1, 2, 5],
    data: new Float32Array([10, 20, 0, 5, 0.9, 10, 20, 5, 5, 0.8])
  }, ["rice"], { maskCoefficientCount: 0 });
  assert.equal(invalidCandidate.statistics.invalidCandidates, 1);
  assert.deepEqual(
    validatePrototypeTensor({ dims: [1, 32, 2, 2], data: new Float32Array(128) }),
    { channels: 32, height: 2, width: 2 }
  );
  const badPrototype = new Float32Array(128);
  badPrototype[0] = Number.NaN;
  assert.throws(() => validatePrototypeTensor({ dims: [1, 32, 2, 2], data: badPrototype }), /non-finite/);
  assert.throws(() => validatePrototypeTensor({ dims: [1, 31, 2, 2], data: new Float32Array(124) }), /channel count/);
});

test("confidence filtering, class-aware NMS and truncation have separate statistics", () => {
  const candidates = [
    { className: "rice", confidence: 0.9, x: 10, y: 10, width: 10, height: 10, id: "keep" },
    { className: "rice", confidence: 0.8, x: 11, y: 10, width: 10, height: 10, id: "nms" },
    { className: "chicken", confidence: 0.7, x: 11, y: 10, width: 10, height: 10, id: "other-class" },
    { className: "rice", confidence: 0.1, x: 80, y: 80, width: 5, height: 5, id: "confidence" },
    { className: "rice", confidence: 0.6, x: 40, y: 40, width: 8, height: 8, id: "limit" }
  ];
  const result = processDetections(candidates, { confidenceThreshold: 0.25, iouThreshold: 0.45, maxDetections: 2 });
  assert.deepEqual(result.detections.map((item) => item.id), ["keep", "other-class"]);
  assert.deepEqual(result.statistics, {
    originalCandidates: 5,
    invalidCandidates: 0,
    removedByConfidence: 1,
    afterConfidenceFiltering: 4,
    suppressedByNms: 1,
    afterNms: 3,
    discardedByMaxDetections: 1,
    finalDetections: 2,
    truncated: true
  });
  assert.ok(calculateIoU(candidates[0], candidates[1]) > 0.45);
  assert.equal(applyNMS([candidates[0], { ...candidates[0], className: "egg" }]).length, 2);
  assert.equal(applyNMS([
    { ...candidates[0], x: 10 },
    { ...candidates[0], x: 18, confidence: 0.8 }
  ]).length, 2);
  assert.throws(() => processDetections(candidates, { confidenceThreshold: 2 }), /confidence/);
});

test("image upload limits accept normal inputs and reject oversized or invalid images", () => {
  assert.equal(validateImageInput({ type: "image/jpeg", size: 1000, width: 4000, height: 3000 }).pixelCount, 12_000_000);
  assert.throws(() => validateImageInput({ type: "image/gif", size: 100, width: 10, height: 10 }), /JPEG, PNG or WebP/);
  assert.throws(() => validateImageInput({ type: "image/png", size: 21 * 1024 * 1024, width: 10, height: 10 }), /20 MB/);
  assert.throws(() => validateImageInput({ type: "image/png", size: 100, width: 9000, height: 1 }), /dimensions exceed/);
  assert.throws(() => validateImageInput({ type: "image/png", size: 100, width: 5000, height: 5000 }), /20,000,000 pixels/);
  assert.throws(() => validateImageInput({ type: "image/png", size: 100, width: 0, height: 2 }), /decoded/);
});

test("calibration applies independent axis scales to pixel distances and areas", () => {
  assert.equal(calculatePixelScale(200, 260), 1.3);
  assert.equal(pixelsToCentimetres(100, 1.3), 13);
  assert.deepEqual(calculateReferenceScale(200, 100, 260, 130), { horizontal: 1.3, vertical: 1.3 });
  assert.equal(calculateAreaCm2(10000, 0.5), 25);
  assert.equal(calculateAreaCm2(10000, { horizontal: 0.5, vertical: 1 }), 50);
  const calibration = createPlateCalibration({
    referenceWidthPixels: 200,
    referenceHeightPixels: 100,
    realWidthMm: 100,
    realHeightMm: 100
  });
  assert.deepEqual(calibration.scaleMmPerPixel, { horizontal: 0.5, vertical: 1 });
  assert.equal(calibration.scaleDifferencePercent, 100);
  assert.match(calibration.limitations.join(" "), /perspective/i);
  assert.throws(() => calculateAreaCm2(2, { horizontal: 0.5, vertical: 0 }), /area/);
  assert.throws(() => calculatePixelScale(0, 260), /greater than zero/);
});

test("letterbox transforms round-trip original coordinates and clip model boxes", () => {
  const transform = letterboxTransform(100, 50, 640, 640);
  assert.equal(transform.offsetY, 160);
  assert.deepEqual(transform.toOriginalPoint(320, 320), { x: 50, y: 25 });
  assert.deepEqual(transform.toModelPoint(50, 25), { x: 320, y: 320 });
  assert.deepEqual(
    transformBoxToOriginal({ x: 320, y: 320, width: 64, height: 64 }, transform, 100, 50),
    { x: 50, y: 25, width: 10, height: 10, coordinateSpace: "original-image-pixels" }
  );
});

test("measurement respects letterbox padding and carries original image dimensions", () => {
  const transform = letterboxTransform(100, 50, 640, 640);
  const mask = new Uint8Array(4 * 4).fill(1);
  const area = calculateMaskArea(mask, 4, 4, { letterbox: transform, modelWidth: 640, modelHeight: 640 });
  assert.equal(area.maskPixelCount, 8);
  assert.equal(area.coveragePercent, 100);
  const measurement = createObjectMeasurement(
    { className: "rice", confidence: 0.8, x: 50, y: 25, width: 10, height: 10 },
    mask,
    4,
    4,
    100,
    50,
    { letterbox: transform, modelWidth: 640, modelHeight: 640 }
  );
  assert.equal(measurement.originalImageDimensions.width, 100);
  assert.equal(measurement.modelInputMaskPixelCount, 5000);
});

test("volume and mass formulas use explicit units and validate inputs", () => {
  assert.equal(calculateEllipsoidVolume(2, 2, 2), (Math.PI / 6) * 8);
  assert.equal(calculateMoundVolume(2, 2, 2), (Math.PI / 4) * 8);
  assert.equal(calculateFlatFoodVolume(10, 0.5), 5);
  assert.equal(calculateMass(100, 0.8), 80);
  assert.throws(() => calculateFlatFoodVolume(-1, 1), /greater than zero/);
});

test("prototype density and nutrition records expose provenance and missing lookups", () => {
  const riceDensity = getFoodDensityRecord("rice_cooked");
  assert.equal(riceDensity.valueGPerCm3, 0.8);
  assert.equal(riceDensity.status, "approximate");
  assert.equal(riceDensity.units, "g/cm3");
  assert.equal(riceDensity.densityType, "bulk");
  assert.equal(riceDensity.verificationStatus, "not_independently_verified");
  assert.equal(getFoodDensityRecord("unknown"), null);
  assert.equal(getFoodDensity("unknown"), null);
  assert.equal(getFoodDensity("constructor"), null);
  const rice = getFoodNutrition("rice_cooked");
  assert.equal(rice.per100g.calories, 130);
  assert.equal(rice.preparationState, "cooked");
  assert.equal(rice.provenance.status, "provisional");
  assert.equal(rice.provenance.sourceIdentifier, null);
  assert.equal(getFoodNutrition("unknown"), null);
  assert.equal(getFoodNutrition("toString"), null);
  assert.equal(getFoodNutritionForIngredient("chicken", "raw"), null);
  assert.equal(getFoodNutritionForIngredient("chicken", "cooked").per100g.protein, 31);
  assert.deepEqual(calculateNutrition(80, rice), { calories: 104, protein: 2.16, carbohydrates: 22.56, fat: 0.24, fibre: 0.32 });
});

test("ingredient results prevent unknown-preparation nutrition and safely combine valid records", () => {
  const baseDetection = { className: "rice", confidence: 0.9, x: 50, y: 40, width: 20, height: 15 };
  const unknown = createIngredientResult({
    detectionId: "d1",
    detection: baseDetection,
    imageWidth: 100,
    imageHeight: 100,
    mask: { mask: new Uint8Array([1]), maskWidth: 1, maskHeight: 1, maskPixelCount: 1 },
    areaCm2: null
  });
  assert.equal(unknown.foodIdentifier, "rice");
  assert.equal(unknown.preparationState.value, "unknown");
  assert.equal(unknown.measurement.volume.status, "unavailable");
  assert.equal(unknown.measurement.mass.status, "unavailable");
  assert.equal(unknown.measurement.nutrition.status, "unavailable");

  const measured = createIngredientResult({
    detectionId: "d2",
    detection: baseDetection,
    imageWidth: 100,
    imageHeight: 100,
    mask: { mask: new Uint8Array([1]), maskWidth: 1, maskHeight: 1, maskPixelCount: 1 },
    areaCm2: 10,
    volumeCm3: 5,
    volumeMethod: "measured thickness",
    preparationState: "cooked"
  });
  assert.equal(measured.measurement.mass.value, 4);
  assert.equal(measured.measurement.nutrition.values.protein, 0.11);
  assert.equal(measured.measurementUncertainty.status, "not_fully_quantified");
  const combined = calculateCombinedNutrition([unknown, measured]);
  assert.deepEqual(combined.includedDetectionIds, ["d2"]);
  assert.deepEqual(combined.excludedDetectionIds, ["d1"]);
  assert.equal(combined.values.calories, 5.2);
  const invalidNutrition = {
    ...measured,
    detectionId: "bad",
    measurement: {
      ...measured.measurement,
      nutrition: {
        ...measured.measurement.nutrition,
        values: { calories: Number.NaN }
      }
    }
  };
  assert.deepEqual(calculateCombinedNutrition([measured, invalidNutrition]).includedDetectionIds, ["d2"]);
  assert.throws(() => createIngredientResult({ detection: {}, imageWidth: 1, imageHeight: 1 }), /confidence/);
});

test("calibrated area, measured thickness, mass and nutrition integrate end to end", () => {
  const calibration = {
    scaleMmPerPixel: { horizontal: 0.5, vertical: 1 },
    confidence: "user-provided-not-independently-verified"
  };
  const detection = {
    className: "rice",
    confidence: 0.9,
    x: 25,
    y: 25,
    width: 10,
    height: 8,
    coordinateSpace: "original-image-pixels"
  };
  const result = createIngredientResult({
    detectionId: "rice-1",
    detection,
    imageWidth: 50,
    imageHeight: 50,
    calibration,
    areaCm2: calculateAreaCm2(1000, calibration.scaleMmPerPixel),
    volumeCm3: calculateFlatFoodVolume(5, 2),
    volumeMethod: "calibrated mask area × measured thickness",
    preparationState: "cooked"
  });
  assert.equal(result.maskArea.squareCentimetres.value, 5);
  assert.equal(result.measurement.volume.value, 10);
  assert.equal(result.measurement.mass.value, 8);
  assert.equal(result.measurement.nutrition.values.calories, 10.4);
  assert.equal(result.measurement.nutrition.values.protein, 0.22);
  assert.equal(calculateCombinedNutrition([result]).values.calories, 10.4);
});

test("direct food calculations require an available density and do not invent nutrition", () => {
  const rice = measureFood("rice_cooked", 100);
  assert.equal(rice.estimatedMassGrams, 80);
  assert.equal(rice.estimatedNutrition.protein, 2.16);
  assert.equal(measureFood("chicken_raw", 10).estimatedNutrition, null);
  assert.throws(() => measureFood("unknown", 10), /Unknown food identifier/);
  assert.throws(() => calculateNutrition(10, {}), /at least one nutrient/);
  assert.throws(() => calculateNutrition(10, { per100g: { protein: -1 } }), /Invalid value/);
});

test("cooking science foundation does not claim implemented processes", () => {
  const report = createCookingScienceReport({
    originalMassGrams: 100,
    cookedMassGrams: 75,
    originalNutrition: { protein: 20 },
    cookedNutrition: { protein: 26 }
  });
  assert.equal(report.implemented, false);
  assert.equal(report.massChangePercent, -25);
  assert.equal(report.concentrationChanges.protein.differencePer100g, 6);
  assert.equal(report.processStatus.water_evaporation, "not_implemented");
});
