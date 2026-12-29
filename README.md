# NutriGO-Core

NutriGO-Core is a browser-first research prototype for food recognition, segmentation, two-dimensional measurement and nutrition estimation. The initial model targets a Singaporean and Southeast Asian food subset and is designed to grow toward depth-aware, cooking-aware AI assistance.

**This repository is a prototype.** Segmentation is not a clinical measurement system, nutrition data are not all independently audited, and ordinary RGB images do not provide reliable height or volume.

## Current capabilities

- Loads a YOLO11n-seg ONNX model in a browser with ONNX Runtime Web.
- Accepts JPEG, PNG and WebP uploads, validates file size/type and uses letterboxed 640×640 preprocessing.
- Parses 3-D detection tensors and 4-D mask-prototype tensors, applies confidence filtering and class-aware NMS, and supports a configurable detection limit.
- Reconstructs independent binary masks and creates a separate visual overlay for overlapping detections.
- Converts model/letterbox coordinates to original-image coordinates.
- Provides optional known-reference calibration for plate width and height.
- Exposes modular ellipsoid, mound and flat-food volume functions.
- Calculates mass from volume and density and calculates nutrients for validated, existing records.
- Labels prototype density and nutrition records as approximate/provisional.
- Provides a cooking-science foundation that explicitly marks transformations as not implemented.
- Includes Node assertion tests, browser assertion pages and a segmentation metric CLI.

## Not currently implemented

- Cooking-method recognition
- Automatic preparation-state recognition
- Depth or height estimation from RGB
- Perspective-calibrated 3-D reconstruction
- Verified Singapore food-composition imports
- Cooking yield and nutrient-retention models
- Backend API, AR interface or autonomous maintenance agent

## Repository structure

```text
index.html                         Browser inference and measurement UI
models/food-segmentation/          ONNX model and model documentation
src/config/food-identifiers.js     Central model-label/database identifier map
src/inference/                    Mask and postprocessing utilities
src/measurement/                  Calibration, volume, mass and density
src/nutrition/                    Nutrition records and mass scaling
src/cooking/cooking-science.js    Future cooking transformation foundation
tests/unit/                       Node assertion tests
tests/inference/                  Browser mask assertions
tests/measurement/                Browser measurement assertions
tests/segmentation/               Dataset mask metrics
docs/                             Architecture and maintenance documentation
```

## Installation and execution

The browser UI requires serving over HTTP rather than opening `index.html` with `file://`.

```bash
cd NutriGO-Core
python3 -m http.server 4173
```

Open `http://localhost:4173`, load the model, then upload an image and run recognition.

For Node tests:

```bash
npm test
```

For segmentation metric dependencies:

```bash
python3 -m venv .venv
.venv/bin/pip install -r requirements-test.txt
.venv/bin/python tests/segmentation/evaluate_iou.py --pred prediction.png --ref reference.png
```

For directory-based per-class and dataset metrics:

```bash
.venv/bin/python tests/segmentation/evaluate_iou.py \
  --pred-dir /path/to/predictions \
  --ref-dir /path/to/references
```

## Inference pipeline

1. Validate the image and decode it in the browser.
2. Apply RGB letterboxing to 640×640 with gray padding.
3. Normalize RGB channels to `[0, 1]` and create NCHW float32 input.
4. Run YOLO11n-seg ONNX with the WASM execution provider.
5. Interpret the detection tensor and segmentation prototype.
6. Filter confidence, suppress class-aware overlapping boxes and apply the user-selected detection limit.
7. Combine prototype channels with each detection's coefficients, threshold the mask and preserve one independent mask per detection.
8. Reverse letterboxing and resize masks/bounding boxes into original-image coordinates.
9. Present separate mask measurements and a combined visual overlay.

Model-space pixels and box areas are not physical measurements.

## Calibration and measurement limitations

The optional plate calibration supports horizontal and vertical pixel scales from a user-provided rectangular reference. It does not correct perspective, lens distortion or camera tilt and does not establish object height. Plane-parallel assumptions are most defensible.

Volume functions are geometric approximations only:

- Ellipsoid: proportioned 3-D portions.
- Elliptical mound: piled foods.
- Flat food: area × measured thickness.

No height should be invented from a conventional RGB image. When height, depth or validated area is unavailable, height/volume must remain unknown.

Mass is computed as `volume_cm3 × density_g/cm3`. Density and mass uncertainty are exposed as prototype estimates. Bulk and intrinsic density are distinct in the density record.

## Nutrition and provenance

Nutrition records use per-100-g edible portions and mass scaling. Existing legacy values are labeled `provisional` and cite the USDA FoodData Central portal as a future verification target, but no specific record or precision is claimed. Records not in the database return an explicit missing-data error.

## Testing

`npm test` executes assertion-based Node tests for:

- Central class mapping
- Binary masks and empty masks
- NMS and configurable limits
- Letterbox/calibration behavior
- Volume and mass
- Density status
- Nutrition and missing identifiers
- Cooking-science status

Browser test pages provide DOM-level assertion checks. The segmentation script reports IoU, Dice, precision, recall and true/false positives/negatives. Directory mode adds per-mask-name metrics and dataset-level aggregation.

## Architecture for future systems

The measurement pipeline should accept structured data:

```text
image { width, height, colorSpace }
detections[] { identifier, preparation, confidence, box, mask }
calibration { type, scaleMmPerPixel, assumptions, limitations }
measurements[] { volumeCm3?, massGrams?, uncertainty }
nutrition[] { per100g, source, status, calculatedValues }
```

The existing modules can later be replaced or extended for:

- Backend food-composition lookup
- Depth-estimation and RGB-D measurement
- Cooking-stage and preparation-state recognition
- Verified raw/cooked food records
- AR overlays and cooking guidance

See `docs/architecture.md`, `docs/cooking-science.md` and `docs/maintenance-agent.md`.

## Known limitations

- Model performance is not independently benchmarked in this repository.
- A 20-class segmentation model does not prove that an ingredient's cooking method is recognizable.
- Plate calibration is only as good as the user-measured reference and viewpoint.
- Nutrition values are intentionally cautious and incomplete.
- No scientific cooking yield or retention coefficients are assumed.
