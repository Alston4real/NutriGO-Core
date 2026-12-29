export function decodeDetectionTensor(tensor, classNames, { maskCoefficientCount = 32 } = {}) {
  if (
    !tensor ||
    !Array.isArray(tensor.dims) ||
    tensor.dims.length !== 3 ||
    tensor.dims[0] !== 1 ||
    !ArrayBuffer.isView(tensor.data) ||
    !Array.isArray(classNames) ||
    classNames.length === 0 ||
    !Number.isInteger(maskCoefficientCount) ||
    maskCoefficientCount < 0
  ) {
    throw new Error("Invalid detection tensor or class mapping.");
  }
  const [batch, dimensionA, dimensionB] = tensor.dims;
  if (![batch, dimensionA, dimensionB].every((value) => Number.isInteger(value) && value > 0)) {
    throw new Error("Detection tensor dimensions must be positive integers.");
  }
  const featureCount = 4 + classNames.length + maskCoefficientCount;
  const candidateMajor = dimensionB >= featureCount &&
    (dimensionA < featureCount || dimensionB <= dimensionA);
  const candidateStride = candidateMajor ? dimensionB : dimensionA;
  const candidateCount = candidateMajor ? dimensionA : dimensionB;
  if (candidateStride !== featureCount || tensor.data.length !== batch * dimensionA * dimensionB) {
    throw new Error("Detection tensor shape does not match its data or class count.");
  }

  const candidates = [];
  for (let candidateIndex = 0; candidateIndex < candidateCount; candidateIndex++) {
    const base = candidateMajor ? candidateIndex * candidateStride : candidateIndex;
    const stride = candidateMajor ? 1 : candidateCount;
    let classIndex = -1;
    let confidence = -Infinity;
    for (let index = 0; index < classNames.length; index++) {
      const score = tensor.data[base + (4 + index) * stride];
      if (Number.isFinite(score) && score > confidence) {
        classIndex = index;
        confidence = score;
      }
    }
    if (classIndex < 0) continue;
    const box = [0, 1, 2, 3].map((index) => tensor.data[base + index * stride]);
    if (!box.every(Number.isFinite) || box[2] <= 0 || box[3] <= 0) continue;
    const coefficientOffset = 4 + classNames.length;
    const maskCoefficients = [];
    for (let index = coefficientOffset; index < candidateStride; index++) {
      maskCoefficients.push(tensor.data[base + index * stride]);
    }
    if (!maskCoefficients.every(Number.isFinite)) continue;
    candidates.push({
      candidateIndex,
      className: classNames[classIndex],
      confidence,
      x: box[0],
      y: box[1],
      width: box[2],
      height: box[3],
      maskCoefficients
    });
  }
  return {
    candidates,
    statistics: {
      tensorCandidates: candidateCount,
      invalidCandidates: candidateCount - candidates.length
    }
  };
}

export function validatePrototypeTensor(tensor) {
  if (
    !tensor ||
    !Array.isArray(tensor.dims) ||
    tensor.dims.length !== 4 ||
    tensor.dims[0] !== 1 ||
    !ArrayBuffer.isView(tensor.data) ||
    tensor.dims.some((dimension) => !Number.isInteger(dimension) || dimension <= 0) ||
    tensor.data.length !== tensor.dims.reduce((total, dimension) => total * dimension, 1)
  ) {
    throw new Error("Invalid segmentation prototype tensor.");
  }
  const [, channels, height, width] = tensor.dims;
  if (channels !== 32) {
    throw new Error(`Unsupported segmentation prototype channel count: ${channels}.`);
  }
  for (const value of tensor.data) {
    if (!Number.isFinite(value)) {
      throw new Error("Segmentation prototype tensor contains non-finite values.");
    }
  }
  return { channels, height, width };
}
