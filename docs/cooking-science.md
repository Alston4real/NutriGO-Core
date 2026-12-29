# Cooking Science Foundation

## Implemented state

The repository implements no cooking conversion science. `src/cooking/cooking-science.js` provides a status report for mass and concentration changes, but process values remain `not_implemented`.

## Required future model inputs

- Raw and cooked food identifier
- Cooking method and stage
- Initial edible mass
- Cooking time, temperature and vessel conditions
- Added oil, water and cooking-liquid quantities
- Final edible mass and liquid transfer
- Nutrient-assay or retained-reference data

## Nutrient accounting principle

Concentration and total quantity are different:

```text
total nutrient = nutrient per 100 g × edible mass / 100
```

Moisture loss can increase per-100-g concentration while total nutrient mass remains constant or decreases. Degradation and liquid transfer require separate experimental or validated coefficients.

## Processes

| Process | Current status | Required evidence |
|---|---|---|
| Water absorption | Not implemented | Food-, method- and time-specific yield data |
| Water evaporation | Not implemented | Controlled mass and moisture measurements |
| Fat absorption/loss | Not implemented | Added and retained fat measurements |
| Nutrient degradation | Not implemented | Temperature/time nutrient assays |
| Nutrient retention | Not implemented | Food-specific retention factors |
| Edible mass change | Not implemented | Pre/post-cooked mass records |
| Nutrient transfer | Not implemented | Food and liquid assays |

No coefficients in this repository should be interpreted as validated cooking-science values.
