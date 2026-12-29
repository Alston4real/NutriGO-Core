import {
  convertMaskAreaToImagePixels
} from "./calibration.js";
/**
 * NutriGO Individual Object Measurements
 *
 * Stores measurements separately for each
 * detected food object.
 */

/**
 * Calculate the bounding-box dimensions.
 */
export function calculateObjectDimensions(detection) {
  if (
    !detection ||
    !Number.isFinite(detection.x) ||
    !Number.isFinite(detection.y) ||
    !Number.isFinite(detection.width) ||
    !Number.isFinite(detection.height) ||
    detection.width <= 0 ||
    detection.height <= 0
  ) {
    throw new Error("Invalid detection dimensions.");
  }

  return {
    widthPixels: detection.width,
    heightPixels: detection.height,
    boundingBoxAreaPixels:
      detection.width * detection.height
  };
}

/**
 * Count pixels belonging to an individual binary mask.
 *
 * maskData should contain one value per pixel:
 * 0 = background
 * 1 = food
 */
export function calculateMaskArea(maskData, width, height, {
  letterbox = null,
  modelWidth = width,
  modelHeight = height
} = {}) {
  if (
    !maskData ||
    maskData.length !== width * height ||
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(modelWidth) ||
    !Number.isFinite(modelHeight) ||
    modelWidth <= 0 ||
    modelHeight <= 0
  ) {
    throw new Error("Invalid segmentation mask.");
  }

  let foodPixels = 0;
  let imagePixels = 0;

  for (let index = 0; index < maskData.length; index++) {
    let belongsToImage = true;
    if (letterbox) {
      const x = index % width;
      const y = Math.floor(index / width);
      const centerX = (x + 0.5) * modelWidth / width;
      const centerY = (y + 0.5) * modelHeight / height;
      belongsToImage = !(
        centerX < letterbox.offsetX ||
        centerX > letterbox.offsetX + letterbox.scaledWidth ||
        centerY < letterbox.offsetY ||
        centerY > letterbox.offsetY + letterbox.scaledHeight
      );
    }
    if (!belongsToImage) continue;
    imagePixels++;
    if (maskData[index] === 1) foodPixels++;
  }

  return {
    maskPixelCount: foodPixels,
    coveragePercent: imagePixels ? (foodPixels / imagePixels) * 100 : 0
  };
}

/**
 * Create a measurement record for one food item.
 */
export function createObjectMeasurement(
  detection,
  maskData,
  maskWidth,
  maskHeight,
  imageWidth,
  imageHeight,
  { letterbox = null, modelWidth = maskWidth, modelHeight = maskHeight } = {}
) {
  if (
    !Number.isFinite(imageWidth) ||
    !Number.isFinite(imageHeight) ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    throw new Error("Invalid original image dimensions.");
  }
  const dimensions = calculateObjectDimensions(detection);

  const maskArea = calculateMaskArea(
    maskData,
    maskWidth,
    maskHeight,
    { letterbox, modelWidth, modelHeight }
  );

  const modelInputMaskPixelCount = letterbox
    ? maskArea.maskPixelCount *
      (modelWidth / maskWidth / letterbox.scale) *
      (modelHeight / maskHeight / letterbox.scale)
    : convertMaskAreaToImagePixels(
      maskArea.maskPixelCount,
      maskWidth,
      maskHeight,
      imageWidth,
      imageHeight
    );

  return {
    food: detection.className,
    confidence: detection.confidence,
    dimensions,
    maskArea,
    modelInputMaskPixelCount,
    originalImageDimensions: { width: imageWidth, height: imageHeight },
    maskCoordinateSpace: letterbox ? "model-prototype-pixels" : "image-pixels"
  };
}

