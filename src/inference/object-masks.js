
/**
 * NutriGO Individual Object Masks
 *
 * Converts model mask probabilities into
 * separate binary masks for each detection.
 */

export function createBinaryMask(
  maskProbabilities,
  width,
  height,
  threshold = 0.5
) {
  validateMaskDimensions(maskProbabilities, width, height);
  if (!Number.isFinite(threshold) || threshold < 0 || threshold > 1) {
    throw new Error("Invalid mask threshold.");
  }

  const binaryMask = new Uint8Array(width * height);

  for (let i = 0; i < maskProbabilities.length; i++) {
    binaryMask[i] =
      maskProbabilities[i] >= threshold ? 1 : 0;
  }

  return binaryMask;
}

export function validateMaskDimensions(maskProbabilities, width, height) {
  if (
    !ArrayBuffer.isView(maskProbabilities) &&
    !Array.isArray(maskProbabilities)
  ) {
    throw new Error("Invalid mask probabilities.");
  }
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    maskProbabilities.length !== width * height
  ) {
    throw new Error("Invalid mask probabilities or dimensions.");
  }
}

export function countMaskPixels(binaryMask) {
  if (!binaryMask) {
    throw new Error("Invalid binary mask.");
  }

  let count = 0;

  for (const pixel of binaryMask) {
    if (pixel === 1) count++;
  }

  return count;
}

export function createObjectMaskRecord(
  detection,
  maskProbabilities,
  width,
  height,
  threshold = 0.5
) {
  const binaryMask = createBinaryMask(
    maskProbabilities,
    width,
    height,
    threshold
  );

  return {
    detectionId: detection.detectionId ?? null,
    className: detection.className,
    confidence: detection.confidence,
    mask: binaryMask,
    maskWidth: width,
    maskHeight: height,
    maskPixelCount: countMaskPixels(binaryMask),
    coordinateSpace: "model-prototype-pixels"
  };
}

