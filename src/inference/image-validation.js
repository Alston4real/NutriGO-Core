export const IMAGE_LIMITS = Object.freeze({
  maxUploadBytes: 20 * 1024 * 1024,
  maxWidth: 8192,
  maxHeight: 8192,
  maxPixels: 20_000_000,
  supportedTypes: Object.freeze(["image/jpeg", "image/png", "image/webp"])
});

export function validateImageInput({ type, size, width, height }) {
  if (!IMAGE_LIMITS.supportedTypes.includes(type)) {
    throw new Error("Please select a JPEG, PNG or WebP image.");
  }
  if (!Number.isFinite(size) || size <= 0 || size > IMAGE_LIMITS.maxUploadBytes) {
    throw new Error("Image file must be larger than 0 bytes and no more than 20 MB.");
  }
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
    throw new Error("The selected file could not be decoded as a valid image.");
  }
  if (width > IMAGE_LIMITS.maxWidth || height > IMAGE_LIMITS.maxHeight) {
    throw new Error(`Image dimensions exceed the supported limit of ${IMAGE_LIMITS.maxWidth} × ${IMAGE_LIMITS.maxHeight} pixels.`);
  }
  if (width * height > IMAGE_LIMITS.maxPixels) {
    throw new Error(`Image exceeds the supported limit of ${IMAGE_LIMITS.maxPixels.toLocaleString()} pixels.`);
  }
  return { width, height, pixelCount: width * height };
}
