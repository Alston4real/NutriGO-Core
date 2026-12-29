
# NutriGO YOLO11n-seg Model

## Model status

The repository retains `best.onnx`, an exported YOLO11n-seg model. It is served by `index.html` using ONNX Runtime Web in the browser. The original training work used a 20-class NutriGO mapping derived from FoodSeg103. Training configuration and original evaluation artifacts are not included in this repository.

## Architecture

- Base architecture: YOLO11n-seg
- Export format: ONNX
- ONNX IR version observed in this repository: 8
- No model-replacement justification is established: this repair retains the existing model.

## Input

- Name: `images`
- Shape: `1 × 3 × 640 × 640`
- Data type: float32
- Color order: RGB
- Preprocessing: preserve aspect ratio, letterbox to 640×640, pad with gray 114 RGB, divide channels by 255

## Outputs observed

- `output0`: `1 × 56 × 8400`
- `output1`: `1 × 32 × 160 × 160`

The detection tensor layout is `box(4) + 20 class scores + 32 mask coefficients`. The prototype tensor contains 32 prototype channels at 160×160. The browser postprocessor supports both candidate-major (`8400×56`) and feature-major (`56×8400`) layouts defensively.

## Postprocessing

1. Select the highest class score for each candidate.
2. Filter at a configurable confidence threshold, default 25%.
3. Sort candidates by confidence.
4. Apply class-aware box-IoU NMS, default threshold 0.45.
5. Apply the configurable detection limit, default 20. The UI separately reports confidence-filtered, NMS-suppressed, and maximum-limit-discarded candidates, and explicitly warns on truncation.
6. Combine prototype channels and coefficients with sigmoid activation.
7. Retain the detection bounding box and threshold mask probabilities at 0.5.
8. Reverse model letterboxing and represent coordinates in original image dimensions.

## Dataset source

The original work states that FoodSeg103 was the underlying dataset source. Public references include:

- FoodSeg103 project: https://xieenze.github.io/projects/FoodSeg103.html
- FoodSeg103 benchmark repository: https://github.com/LARC-CMU-SMU/FoodSeg103-Benchmark-v1

The complete dataset, original splits and annotation files are not present in this repository.

## NutriGO class identity

The model predicts visual class labels only. Preparation state is not a model output and is not selected by the mapping layer. Food-record data coverage is incomplete and provisional; see `../../docs/food-data-audit.md`.

| Index | NutriGO label | Normalized ingredient identifier | Class status |
|---:|---|---|---|
| 0 | plate | none | Non-food reference |
| 1 | rice | rice | Food; preparation unknown |
| 2 | chicken | chicken | Food; preparation unknown |
| 3 | cucumber | cucumber | Food; preparation unknown |
| 4 | egg | egg | Food; preparation unknown |
| 5 | bean_sprouts | bean_sprouts | Food; preparation unknown |
| 6 | shrimp | shrimp | Food; preparation unknown |
| 7 | sausage | sausage | Food; preparation unknown |
| 8 | noodles | noodles | Food; preparation unknown |
| 9 | sauce | sauce | Food; preparation unknown |
| 10 | pepper | pepper | Food; preparation unknown |
| 11 | fish | fish | Food; preparation unknown |
| 12 | broccoli | broccoli | Food; preparation unknown |
| 13 | lettuce | lettuce | Food; preparation unknown |
| 14 | carrot | carrot | Food; preparation unknown |
| 15 | tomato | tomato | Food; preparation unknown |
| 16 | onion | onion | Food; preparation unknown |
| 17 | potato | potato | Food; preparation unknown |
| 18 | bread | bread | Food; preparation unknown |
| 19 | other_ingredients | none | Food-like unknown; identity unavailable |

The model does not have separately validated raw/cooked classes. Every food class requires an explicit preparation-state selection for database lookup; an unknown state never selects a cooked or raw variant.

## Known limitations

- No reproducible training configuration or training log is stored.
- No dataset license, exact split provenance or class-instance counts are stored.
- Browser validation is qualitative until benchmark annotations are available.
- Segmentation does not recognize cooking methods by itself.
- Confidence and IoU values do not establish mass, volume or nutrition.
- Original physical height, depth and perspective cannot be inferred from RGB alone.
- Plate/other reference calibration may be inaccurate for tilted or partially occluded objects.

## Missing information to reproduce training

1. Exact source commit or dataset snapshot and license.
2. Original FoodSeg103-to-NutriGO class mapping.
3. Dataset split, image and instance counts.
4. Augmentation, optimizer, learning rate, epochs and export settings.
5. Hardware and environment versions.
6. Precision/recall, IoU, mAP and per-class validation reports.
7. Loss curves and confidence/NMS thresholds used during training.
