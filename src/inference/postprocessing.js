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
  if (!Number.isFinite(iouThreshold) || iouThreshold < 0 || iouThreshold > 1) {
    throw new Error("Invalid IoU threshold.");
  }
  if (!Number.isInteger(maxDetections) || maxDetections < 1) {
    throw new Error("Invalid maximum detection count.");
  }

  const remaining = [...predictions].sort((a, b) => b.confidence - a.confidence);
  const selected = [];
  while (remaining.length && selected.length < maxDetections) {
    const best = remaining.shift();
    selected.push(best);
    for (let i = remaining.length - 1; i >= 0; i--) {
      if (
        remaining[i].className === best.className &&
        calculateIoU(best, remaining[i]) > iouThreshold
      ) {
        remaining.splice(i, 1);
      }
    }
  }
  return selected;
}
