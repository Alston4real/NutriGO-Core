# NutriGO Architecture

## Boundaries

| Layer | Responsibility | Current implementation |
|---|---|---|
| Inference | Load model, preprocess, postprocess, return detections/masks | Browser and ONNX Runtime Web |
| Identifier mapping | Map model labels to database IDs | `src/config/food-identifiers.js` |
| Calibration | Convert calibrated pixel dimensions to physical units | `src/measurement/calibration.js` |
| Measurement | Area, geometry, volume and mass | `src/measurement/*` |
| Nutrition | Per-100-g records and mass scaling | `src/nutrition/*` |
| Cooking science | Future transformation modeling | `src/cooking/cooking-science.js` |
| UI | Upload, status and visualization | `index.html` |

## Structured pipeline contract

Recommended forward-compatible objects:

```json
{
  "image": {
    "width": 3024,
    "height": 4032,
    "colorSpace": "sRGB"
  },
  "detections": [{
    "identifier": "chicken_cooked",
    "modelLabel": "chicken",
    "preparation": null,
    "confidence": 0.0,
    "box": { "x": 0, "y": 0, "width": 0, "height": 0, "unit": "px" },
    "mask": { "width": 0, "height": 0, "data": "consumer-defined" }
  }],
  "calibration": {
    "type": "none",
    "units": "mm",
    "scaleMmPerPixel": null,
    "assumptions": [],
    "limitations": []
  },
  "measurement": {
    "areaCm2": null,
    "volumeCm3": null,
    "massGrams": null,
    "uncertainty": null
  },
  "nutrition": {
    "basis": "per 100 g",
    "values": {},
    "source": null,
    "status": "missing"
  }
}
```

The browser currently reports pixel masks and optional 2-D calibrated area, while volume/nutrient pipeline calls remain available through module APIs. Detection fields must not imply real-world dimensions.

## Extension points

- Replace or add postprocessors without changing measurement modules.
- Add RGB-D calibration providers without changing the 2-D fallback contract.
- Add food-composition provider adapters that return explicit provenance.
- Add preparation-state metadata only after a separate validated model or user confirmation.
- Add cooking-state transformations by attaching process inputs and result mass/nutrient deltas.
- Keep user-facing AR separate from maintenance and diagnostic access.
