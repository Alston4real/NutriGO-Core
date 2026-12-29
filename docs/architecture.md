# NutriGO-Core architecture

## Executed browser flow

`index.html` validates upload type, size and decoded dimensions, resizes with aspect-preserving letterboxing to the ONNX model's 640×640 RGB input, then runs the existing YOLO11n-seg model with ONNX Runtime Web. `src/inference/detection-decoding.js` validates and decodes model tensors; `postprocessing.js` filters confidence, performs class-aware box NMS, applies the configured limit, and reports each count separately. Per-detection sigmoid prototype masks remain at prototype resolution, not full image resolution.

The UI reverse-transforms boxes to original image coordinates and passes original image size, model-space mask, letterbox transform and optional calibration into the object measurement layer. Ingredient identity is obtained from the centralized class mapping; preparation remains unknown until explicitly selected. A user-entered thickness can be paired with calibrated 2-D mask area for a flat-food volume estimate. The nutrition layer requires a matching volume, density, preparation-specific nutrition record and estimated mass. Combined nutrition sums only individual results meeting those requirements.

## Coordinate and area contract

Letterbox uses:

```text
scale = min(modelWidth / imageWidth, modelHeight / imageHeight)
offsetX = (modelWidth - imageWidth × scale) / 2
offsetY = (modelHeight - imageHeight × scale) / 2
modelPoint = originalPoint × scale + offset
originalPoint = (modelPoint - offset) / scale
```

Reference calibration independently calculates `horizontal_mm_per_pixel` and `vertical_mm_per_pixel`. For each valid foreground prototype cell, the model-space cell width and height are mapped to original-image pixels using the letterbox scale. Calibrated area is:

```text
area_cm2 = original_mask_pixel_area
           × horizontal_mm_per_pixel
           × vertical_mm_per_pixel / 100
```

Distances use the matching axis scale; `10 mm = 1 cm`, and `100 mm² = 1 cm²`. Calibration is user-provided, not automatically detected or independently checked. No perspective correction or object height is available.

## Structured data

Ingredient results from `createIngredientResult` include detection ID, model class, normalized identity, confidence, compact segmentation mask and coordinate space, original image size, bounding box, mask area, calibration status, optional physical dimensions, preparation state, volume, density, mass, nutrition, and warnings. Missing measurements are represented as unavailable rather than numeric placeholders.

`createFoodMeasurement` resolves only a record matching the explicit preparation state. `calculateCombinedNutrition` excludes unavailable or otherwise incomplete ingredient results and reports which detection IDs were included and excluded. Values from existing databases remain provisional.

## Image and memory bounds

The UI accepts JPEG/PNG/WebP only, with a 20 MiB upload limit, maximum width/height 8192 and maximum 20 megapixels. The source remains available for preview and measurement context. The model uses a fixed 640×640 input. Object masks are binary arrays on the model's prototype grid; the overlay is also 640×640. This avoids one full-resolution binary allocation and full-resolution image-data copy per detection. Allocation failures surface a user-facing error. The limits bound browser allocations but do not guarantee that every device can run the model.

## Data and evaluation

The class-by-class mapping and actual prototype-record coverage are documented in [`food-data-audit.md`](food-data-audit.md). No authoritative nutrition or density source identifiers were available to verify. Missing records remain missing. See the model README for model tensor layout and dataset provenance limitations.

The evaluator supports binary masks and semantic integer-label masks. Semantic class metrics require explicit class-ID names; file-level mask results are reported under `per_image`, never mislabeled as class performance. Dataset class metrics aggregate confusion counts across matched images. A suitable labeled benchmark dataset is not checked in, so no real model performance is claimed.

## Not implemented

Preparation-state recognition, RGB depth/height estimation, perspective-calibrated 3-D reconstruction, automatic plate-size inference, scientifically verified density/nutrition imports, validated cooking yield/retention, AR, and model performance benchmarking remain future work.
