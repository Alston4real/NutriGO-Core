# Food identity, density, and nutrition audit

This inventory reflects the checked-in prototype data, not a scientific validation. Every recognized class has an explicit model-to-ingredient mapping in `src/config/food-identifiers.js`; identity and preparation are separate. The model has no validated raw/cooked output. For each food below, the user must select a preparation state before a database record can be used. `unspecified` is an explicit choice matching only records whose provenance did not specify a preparation state; it is not equivalent to raw or cooked.

“Density records” and “nutrition records” describe existing code entries. Density values are prototype estimates without traceable measurements; nutrition values are legacy prototype values without source-record identifiers. None of these records are independently verified. The USDA FoodData Central URL in legacy nutrition provenance is a general portal reference, not evidence that the values match a particular USDA entry. No Singapore food-composition record was imported.

| Model class | Food ingredient? | Normalized identity | Density record(s) | Nutrition record(s) | Data and state status |
|---|---|---|---|---|---|
| `plate` | No | None (reference object) | None | None | Non-food; preparation not applicable |
| `rice` | Yes | `rice` | `rice_cooked` (bulk; provisional) | `rice_cooked` (provisional) | Cooked record only; state not inferred |
| `chicken` | Yes | `chicken` | `chicken_raw`, `chicken_cooked` (intrinsic; provisional) | `chicken_cooked` (provisional) | Density state variants exist; raw nutrition unavailable; model state unknown |
| `cucumber` | Yes | `cucumber` | `cucumber` (intrinsic; provisional) | `cucumber` (state unspecified; provisional) | No verified state-specific variants |
| `egg` | Yes | `egg` | `egg_cooked` (intrinsic; provisional) | `egg_cooked` (provisional) | Cooked record only; state not inferred |
| `bean_sprouts` | Yes | `bean_sprouts` | Unavailable | Unavailable | Preparation is unknown; records absent |
| `shrimp` | Yes | `shrimp` | `shrimp_cooked` (intrinsic; provisional) | `shrimp_cooked` (provisional) | Cooked record only; state not inferred |
| `sausage` | Yes | `sausage` | `sausage` (intrinsic; provisional) | Unavailable | Density state unspecified; nutrition absent |
| `noodles` | Yes | `noodles` | `noodles_cooked` (bulk; provisional) | Unavailable | Cooked density only; nutrition absent |
| `sauce` | Yes | `sauce` | Unavailable | Unavailable | Type and composition are unspecified |
| `pepper` | Yes | `pepper` | Unavailable | Unavailable | Food subtype/state unspecified |
| `fish` | Yes | `fish` | `fish_raw`, `fish_cooked` (intrinsic; provisional) | Unavailable | Density variants only; species and nutrition absent |
| `broccoli` | Yes | `broccoli` | `broccoli` (intrinsic; provisional) | `broccoli` (state unspecified; provisional) | No verified state-specific variants |
| `lettuce` | Yes | `lettuce` | `lettuce` (bulk; provisional) | Unavailable | Density state unspecified; nutrition absent |
| `carrot` | Yes | `carrot` | `carrot` (intrinsic; provisional) | Unavailable | Density state unspecified; nutrition absent |
| `tomato` | Yes | `tomato` | `tomato` (intrinsic; provisional) | `tomato` (state unspecified; provisional) | No verified state-specific variants |
| `onion` | Yes | `onion` | Unavailable | Unavailable | Records absent |
| `potato` | Yes | `potato` | `potato_cooked` (intrinsic; provisional) | `potato_cooked` (provisional) | Cooked record only; state not inferred |
| `bread` | Yes | `bread` | `bread` (bulk; provisional) | Unavailable | Density state unspecified; nutrition absent |
| `other_ingredients` | Unknown food may be present | None | Unavailable | Unavailable | Detection is not a normalized ingredient identity |

## Record schema and lookup behavior

Nutrition records identify the normalized database record, description, preparation state, per-100-g basis, nutrient units, source name, source URL, optional source identifier, and verification status. Nutrient values are `kcal` for energy and grams for protein, carbohydrate, fat, and fibre. Missing source identifiers and provisional verification status are explicit.

Density records identify the record, preparation state, density in `g/cm3`, measurement type (`intrinsic` or `bulk`), prototype source, missing source reference, and verification status. Existing uncertainty percentages remain labeled as prototype estimates and are not validated confidence intervals.

Lookup functions return `null` for missing data. They do not guess a food, preparation, density, or nutrition entry. The result pipeline requires a user-selected preparation state, a positive volume estimate, a matching density for mass, and a matching nutrition record for nutrition. It exposes unavailable reasons rather than filling gaps.

## Scientific limitations

- No laboratory measurements or specific authoritative source identifiers are present.
- Existing values are retained for prototype compatibility, not promoted to verified data.
- FoodData Central and Singapore databases require explicit record-level sourcing, food-form matching, units, and review before production use.
- Density varies with food species, cut, cooking method, moisture, compaction, and measurement method.
- Nutrition depends on edible portion, exact food and preparation, and source-specific composition.
- A visual class is not evidence of ingredient identity, edible mass, preparation, or food safety.
