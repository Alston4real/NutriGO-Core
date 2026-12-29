# NutriGO-Core

NutriGO-Core is a browser-based food-recognition and segmentation research prototype. It runs the repository's existing YOLO11n-seg ONNX model with ONNX Runtime Web and returns per-detection masks and structured, explicitly qualified measurements. It does **not** establish accurate real-world food volume, mass, or nutrition from an ordinary RGB photograph.

## Implemented pipeline

```text
validated image
  → 640×640 RGB letterbox / ONNX inference
  → tensor validation and candidate decoding
  → confidence filter / class-aware box NMS / configured output cap
  → independent prototype-resolution masks
  → original-image box coordinates and calibrated 2-D mask area (optional)
  → optional user-entered thickness and geometric volume estimate
  → preparation-specific provisional density / nutrition lookup
  → per-ingredient structured results and valid-record-only totals
```

The model predicts only its 20 configured visual classes. It does not infer raw/cooked state. The UI leaves preparation unknown until a user explicitly selects a state. Volume is unavailable unless the user provides calibration and an ingredient thickness; the only currently wired volume method is calibrated mask area × user-measured thickness. This is a simplified flat-food approximation, not a general food-volume solution.

## Running the browser application

Serve the repository over HTTP; opening `index.html` directly is not supported.

```bash
python3 -m http.server 4173
```

Open `http://localhost:4173`, load the model, then select an image. Uploads are limited to JPEG, PNG, or WebP; 20 MiB; 8192 pixels per side; and 20 megapixels. The source image is retained in the browser, inference is letterboxed to 640×640, and each returned mask is retained at the model's prototype resolution rather than expanded into a full-resolution per-detection allocation.

## Food identity, preparation, and data

`src/config/food-identifiers.js` maps every model class to an ingredient-level identifier and explicitly marks non-food/unknown classes. Identity is separate from preparation state and database-record selection. An unknown state never falls through to a cooked or raw nutrition entry. `plate` has no ingredient data; `other_ingredients` has no normalized identity.

Density and nutrition entries are the pre-existing NutriGO prototype values, retained only where they existed. The code labels them approximate/provisional and not independently verified. The FoodData Central link is a general reference, not a source-record citation: individual source IDs are unavailable. No values have been independently imported or verified against USDA or Singapore food-composition records. See [`docs/food-data-audit.md`](docs/food-data-audit.md) for class-by-class coverage and limitations.

Missing records return `null` and are surfaced as unavailable. A mass requires a supplied volume and matching density for the explicitly selected preparation state. Nutrition additionally requires a matching nutrition record. Combined totals include only individual results with estimated mass and a matching nutrition record; estimates remain provisional.

## Coordinates, calibration, and units

The browser preserves aspect ratio when letterboxing to 640×640, records the scale and padding, and reverses the transform for original-image bounding boxes. Prototype masks stay in their own grid; foreground cells in letterbox padding are excluded from area measurement. Their estimated original-image pixel area uses the horizontal and vertical grid-to-image scales, then physical area is:

```text
area_cm² = mask_area_pixels × horizontal_mm_per_pixel
                           × vertical_mm_per_pixel / 100
```

Distances are converted from pixels to millimetres or centimetres using the matching axis scale. Plate width and height, in pixels and millimetres, must all be entered by the user. The app does not automatically establish a plate's dimensions. A reference gives only a global 2-D scale; it does not correct camera tilt, perspective, lens distortion, plate curvature, or food height. Calibration is user-provided and not independently verified.

Geometric volume helpers support ellipsoid, mound, and flat-food equations. They are library functions, not automatic model outputs. No height is inferred from RGB. The UI currently enables only area × user-entered thickness. Estimated mass uses `volume_cm³ × density_g/cm³`; the density values are provisional prototypes with no laboratory provenance. Nutrition scales a per-100-g database entry by estimated mass and is likewise provisional.

## Detection statistics and masks

Inference reports valid decoded candidates, confidence removals, class-aware box-NMS suppressions, maximum-limit discards, and final detections separately. NMS is class-aware and defaults to IoU 0.45; confidence threshold and maximum detections are configurable. A visible truncation warning is shown if detections are dropped by the configured cap. NMS uses bounding-box IoU and can still suppress a real same-class object with a highly overlapping box; masks are independent for detections that survive NMS.

## Segmentation evaluation

`tests/segmentation/evaluate_iou.py` supports binary masks and semantic integer-label masks. Semantic mode takes a JSON class-id-to-name map and reports per-image and per-class IoU, Dice, precision, and recall with dataset aggregation. Matching is by file stem; missing predictions and annotations are reported rather than silently paired. Invalid images, shape mismatches, and class IDs absent from the map are errors. Empty/empty binary masks have IoU and Dice 1; undefined precision/recall are 0. Classes absent from all predictions and references are excluded from mean class scores.

There is no labeled NutriGO validation set in this repository. The evaluator is implemented and tested, but genuine model benchmarking and per-class performance claims are blocked until suitable, correctly labeled predictions and annotations are supplied.

## Tests and checks

```bash
npm test
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-test.txt
npm run test:segmentation
.venv/bin/python -m compileall -q tests/segmentation
npm audit
```

The Node suite covers mapping, tensor decoding, confidence filtering, NMS/truncation, mask processing, image limits, coordinate transforms, anisotropic calibration, area, volume, mass, database lookup, preparation ambiguity, per-item nutrition, and safe combined totals. The Python suite checks binary and semantic metrics, empty masks, class aggregation, missing files, and invalid label cases. Browser integration still requires manually loading the ONNX model in a browser; CI does not claim a browser-driven model benchmark.

## Project layout

```text
index.html                         Browser inference and result UI
models/food-segmentation/          Existing YOLO11n-seg ONNX model
src/config/food-identifiers.js     Central model-label and food-identity mapping
src/inference/                     Decoding, NMS, masks, image constraints
src/measurement/                   Coordinate calibration, area, volume, mass, density
src/nutrition/                     Provisional composition and calculation
tests/unit/                         Node integration/unit tests
tests/segmentation/                 Binary and semantic segmentation metrics/tests
docs/                               Architecture, data audit, scientific limits
```

Depth-aware 3-D reconstruction, preparation-state recognition, laboratory density measurements, verified food-composition records, validated cooking transformations, AR, and performance benchmarking remain future work.
