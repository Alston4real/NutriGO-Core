
/**
 * NutriGO Camera Calibration
 * Converts image pixel measurements into real-world dimensions.
 */

export function calculatePixelScale(referencePixels, realWorldMm) {
  if (
    !Number.isFinite(referencePixels) ||
    !Number.isFinite(realWorldMm) ||
    referencePixels <= 0 ||
    realWorldMm <= 0
  ) {
    throw new Error("Measurements must be greater than zero.");
  }

  return realWorldMm / referencePixels;
}

export function pixelsToMillimetres(pixels, scaleMmPerPixel) {
  if (
    !Number.isFinite(pixels) ||
    !Number.isFinite(scaleMmPerPixel) ||
    pixels < 0 ||
    scaleMmPerPixel <= 0
  ) {
    throw new Error("Invalid pixel measurement or scale.");
  }

  return pixels * scaleMmPerPixel;
}

export function calculateReferenceScale(
  referenceWidthPixels,
  referenceHeightPixels,
  realWidthMm,
  realHeightMm
) {
  return {
    horizontal: calculatePixelScale(
      referenceWidthPixels,
      realWidthMm
    ),
    vertical: calculatePixelScale(
      referenceHeightPixels,
      realHeightMm
    )
  };
}

export function calculateAreaCm2(
  maskPixelCount,
  scaleMmPerPixel
) {
  if (maskPixelCount < 0 || scaleMmPerPixel <= 0) {
    throw new Error("Invalid area measurements.");
  }

  const areaMm2 =
    maskPixelCount * scaleMmPerPixel ** 2;

  return areaMm2 / 100;
}
/**
 * Convert segmentation mask pixels into
 * equivalent pixels in the model input image.
 */
export function convertMaskAreaToImagePixels(
  maskPixelCount,
  maskWidth,
  maskHeight,
  imageWidth,
  imageHeight
) {
  if (
    !Number.isFinite(maskPixelCount) ||
    !Number.isFinite(maskWidth) ||
    !Number.isFinite(maskHeight) ||
    !Number.isFinite(imageWidth) ||
    !Number.isFinite(imageHeight) ||
    maskPixelCount < 0 ||
    maskWidth <= 0 ||
    maskHeight <= 0 ||
    imageWidth <= 0 ||
    imageHeight <= 0
  ) {
    throw new Error("Invalid mask or image dimensions.");
  }

  return maskPixelCount *
    (imageWidth / maskWidth) *
    (imageHeight / maskHeight);
}

export function createPlateCalibration({
  referenceWidthPixels,
  referenceHeightPixels,
  realWidthMm,
  realHeightMm,
  confidence = "unverified",
  assumptions = []
}) {
  const scale = calculateReferenceScale(
    referenceWidthPixels,
    referenceHeightPixels,
    realWidthMm,
    realHeightMm
  );

  const differencePercent =
    Math.abs(scale.horizontal - scale.vertical) /
      Math.min(scale.horizontal, scale.vertical) *
      100;

  return {
    units: "mm",
    type: "known_reference",
    reference: {
      object: "plate",
      widthPixels: referenceWidthPixels,
      heightPixels: referenceHeightPixels,
      widthMm: realWidthMm,
      heightMm: realHeightMm
    },
    scaleMmPerPixel: {
      horizontal: scale.horizontal,
      vertical: scale.vertical
    },
    scaleDifferencePercent: Number(differencePercent.toFixed(2)),
    confidence,
    assumptions: [
      "Reference object dimensions are input-provided and not independently verified.",
      "The image is assumed to be approximately flat or plane-parallel for simple pixel scaling.",
      "Perspective, lens distortion and camera tilt are not automatically corrected.",
      ...assumptions
    ],
    limitations: [
      "A plate reference does not measure object height.",
      "RGB-only footage cannot reliably infer depth.",
      "Non-uniform perspective can invalidate one global scale."
    ]
  };
}

export function letterboxTransform(originalWidth, originalHeight, modelWidth, modelHeight) {
  if (
    ![originalWidth, originalHeight, modelWidth, modelHeight].every(Number.isFinite) ||
    originalWidth <= 0 ||
    originalHeight <= 0 ||
    modelWidth <= 0 ||
    modelHeight <= 0
  ) {
    throw new Error("Invalid letterbox dimensions.");
  }

  const scale = Math.min(modelWidth / originalWidth, modelHeight / originalHeight);
  const scaledWidth = originalWidth * scale;
  const scaledHeight = originalHeight * scale;
  const offsetX = (modelWidth - scaledWidth) / 2;
  const offsetY = (modelHeight - scaledHeight) / 2;

  return {
    scale,
    offsetX,
    offsetY,
    scaledWidth,
    scaledHeight,
    toOriginalPoint(pointX, pointY) {
      return {
        x: (pointX - offsetX) / scale,
        y: (pointY - offsetY) / scale
      };
    }
  };
}
