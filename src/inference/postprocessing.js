export function calculateIoU(a, b) {
  if (!a || !b) return 0;
  const ax1 = a.x - a.width / 2;
  const ay1 = a.y - a.height / 2;
  const ax2 = a.x + a.width / 2;
  const ay2 = a.y + a.height / 2;
  const bx1 = b.x - b.width / 2;
  const by1 = b.y - b.height / 2;
  const bx2 = b.x + b.width / 2;
  const by2 = b.y + b.height / 2;
  const intersectionWidth = Math.max(0, Math.min(ax2, bx2) - Math.max(ax1, bx1));
  const intersectionHeight = Math.max(0, Math.min(ay2, by2) - Math.max(ay1, by1));
  const intersection = intersectionWidth * intersectionHeight;
  const union = a.width * a.height + b.width * b.height - intersection;
  return union > 0 ? intersection / union : 0;
}

export function applyNMS(predictions, { iouThreshold = 0.45, maxDetections = 100 } = {}) {
  if (!Array.isArray(predictions)) throw new Error("Predictions must be an array.");
  validateOptions({ iouThreshold, maxDetections });
  return suppressOverlaps(predictions, { iouThreshold }).selected.slice(0, maxDetections);
}

function validateOptions({ iouThreshold, maxDetections }) {
  if (!Number.isFinite(iouThreshold) || iouThreshold < 0 || iouThreshold > 1) {
    throw new Error("Invalid IoU threshold.");
  }
  if (!Number.isInteger(maxDetections) || maxDetections < 1) {
    throw new Error("Invalid maximum detection count.");
  }
}

function suppressOverlaps(predictions, { iouThreshold }) {
  const byClass = new Map();
  for (const prediction of predictions) {
    const items = byClass.get(prediction.className) ?? [];
    items.push(prediction);
    byClass.set(prediction.className, items);
  }
  const selected = [];
  let suppressedCount = 0;
  for (const classPredictions of byClass.values()) {
    classPredictions.sort((a, b) => b.confidence - a.confidence);
    const suppressed = new Uint8Array(classPredictions.length);
    for (let i = 0; i < classPredictions.length; i++) {
      if (suppressed[i]) continue;
      const best = classPredictions[i];
      selected.push(best);
      for (let j = i + 1; j < classPredictions.length; j++) {
        if (
          !suppressed[j] &&
          calculateIoU(best, classPredictions[j]) > iouThreshold
        ) {
          suppressed[j] = 1;
          suppressedCount++;
        }
      }
    }
  }
  selected.sort((a, b) => b.confidence - a.confidence);
  return { selected, suppressedCount };
}

export function processDetections(candidates, {
  confidenceThreshold = 0.25,
  iouThreshold = 0.45,
  maxDetections = 100,
  invalidCandidateCount = 0
} = {}) {
  if (!Array.isArray(candidates)) throw new Error("Predictions must be an array.");
  validateOptions({ iouThreshold, maxDetections });
  if (!Number.isInteger(invalidCandidateCount) || invalidCandidateCount < 0) {
    throw new Error("Invalid candidate count.");
  }
  if (!Number.isFinite(confidenceThreshold) || confidenceThreshold < 0 || confidenceThreshold > 1) {
    throw new Error("Invalid confidence threshold.");
  }
  const aboveThreshold = candidates.filter((candidate) =>
    Number.isFinite(candidate?.confidence) && candidate.confidence >= confidenceThreshold
  );
  const { selected, suppressedCount } = suppressOverlaps(aboveThreshold, { iouThreshold });
  const detections = selected.slice(0, maxDetections);
  return {
    detections,
    statistics: {
      originalCandidates: candidates.length + invalidCandidateCount,
      invalidCandidates: invalidCandidateCount,
      removedByConfidence: candidates.length - aboveThreshold.length,
      afterConfidenceFiltering: aboveThreshold.length,
      suppressedByNms: suppressedCount,
      afterNms: selected.length,
      discardedByMaxDetections: selected.length - detections.length,
      finalDetections: detections.length,
      truncated: selected.length > detections.length
    }
  };
}
