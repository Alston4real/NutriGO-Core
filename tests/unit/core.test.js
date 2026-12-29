import test from "node:test";
import assert from "node:assert/strict";

import { MODEL_CLASS_NAMES, getFoodIdentifier } from "../../src/config/food-identifiers.js";
import { createBinaryMask, countMaskPixels } from "../../src/inference/object-masks.js";
import { applyNMS, calculateIoU } from "../../src/inference/postprocessing.js";
import {
  calculatePixelScale,
  calculateReferenceScale,
  letterboxTransform
} from "../../src/measurement/calibration.js";
import { calculateEllipsoidVolume, calculateMoundVolume, calculateFlatFoodVolume } from "../../src/measurement/volume.js";
import { calculateMass } from "../../src/measurement/mass.js";
import { getFoodDensityRecord } from "../../src/measurement/density-database.js";
import { getFoodNutrition } from "../../src/nutrition/food-database.js";
import { calculateNutrition } from "../../src/nutrition/nutrition.js";
import { measureFood } from "../../src/measurement/food-measurement.js";
import { createCookingScienceReport } from "../../src/cooking/cooking-science.js";

test("20 model classes are centrally mapped", () => {
  assert.equal(MODEL_CLASS_NAMES.length, 20);
  assert.equal(getFoodIdentifier("rice"), "rice_cooked");
  assert.equal(getFoodIdentifier("other_ingredients"), null);
});

test("binary mask and empty mask behavior", () => {
  const mask = createBinaryMask([0.9, 0.49, 0.5, 0.1], 2, 2);
  assert.deepEqual([...mask], [1, 0, 1, 0]);
  assert.equal(countMaskPixels(mask), 2);
  assert.equal(countMaskPixels(createBinaryMask([0, 0], 1, 2)), 0);
});

test("NMS suppresses overlapping detections and configurable limits", () => {
  const predictions = [
    { className: "rice", confidence: 0.9, x: 10, y: 10, width: 10, height: 10 },
    { className: "rice", confidence: 0.8, x: 11, y: 10, width: 10, height: 10 },
    { className: "chicken", confidence: 0.7, x: 50, y: 50, width: 8, height: 8 }
  ];
  const selected = applyNMS(predictions, { iouThreshold: 0.45, maxDetections: 1 });
  assert.equal(selected.length, 1);
  assert.equal(selected[0].className, "rice");
  assert.ok(calculateIoU(predictions[0], predictions[1]) > 0.45);
  assert.throws(() => applyNMS(predictions, { maxDetections: 0 }), /maximum detection/);
});

test("calibration validates inputs and letterboxing transforms coordinates", () => {
  assert.equal(calculatePixelScale(200, 260), 1.3);
  assert.deepEqual(
    (() => {
      const scale = calculateReferenceScale(200, 100, 260, 130);
      return [scale.horizontal, scale.vertical];
    })(),
    [1.3, 1.3]
  );
  const transform = letterboxTransform(100, 50, 640, 640);
  assert.ok(transform.offsetY > 0);
  assert.deepEqual(transform.toOriginalPoint(320, 320), { x: 50, y: 25 });
  assert.throws(() => calculatePixelScale(0, 260), /greater than zero/);
});

test("volume and mass calculations use explicit units", () => {
  assert.equal(calculateEllipsoidVolume(2, 2, 2), (Math.PI / 6) * 8);
  assert.equal(calculateMoundVolume(2, 2, 2), (Math.PI / 4) * 8);
  assert.equal(calculateFlatFoodVolume(10, 0.5), 5);
  assert.equal(calculateMass(100, 0.8), 80);
  assert.throws(() => calculateFlatFoodVolume(-1, 1), /greater than zero/);
});

test("prototype density records are labeled approximate", () => {
  const rice = getFoodDensityRecord("rice_cooked");
  assert.equal(rice.valueGPerCm3, 0.8);
  assert.equal(rice.status, "approximate");
  assert.equal(rice.units, "g/cm3");
  assert.equal(getFoodDensityRecord("unknown"), null);
});

test("nutrition and pipeline handle known and missing identifiers", () => {
  const databaseRecord = getFoodNutrition("rice_cooked");
  assert.equal(databaseRecord.per100g.calories, 130);
  assert.equal(databaseRecord.provenance.status, "provisional");
  const result = calculateNutrition(80, databaseRecord);
  assert.equal(result.protein, 2.16);
  assert.equal(measureFood("rice_cooked", 100).estimatedMassGrams, 80);
  assert.throws(() => measureFood("unknown", 100), /No density/);
  assert.throws(() => measureFood("rice_cooked", -1), /greater than zero/);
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
