"""Evaluate binary masks or semantic-label segmentation annotations.

Semantic class ids must be encoded in single-channel integer masks and named in
the JSON class map. Directory matching is by filename stem.
"""

import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, UnidentifiedImageError


def load_mask(path, semantic=False):
    try:
        with Image.open(path) as image:
            array = np.array(image)
            mode = image.mode
            grayscale = np.array(image.convert("L")) if mode != "RGBA" else None
    except (OSError, UnidentifiedImageError) as error:
        raise ValueError(f"Invalid mask image {path}: {error}") from error
    if array.size == 0 or array.ndim not in (2, 3):
        raise ValueError(f"Mask {path} is empty or has unsupported dimensions.")
    if semantic:
        if array.ndim != 2 or not np.issubdtype(array.dtype, np.integer):
            raise ValueError(f"Semantic mask {path} must be a single-channel integer label image.")
        if np.any(array < 0):
            raise ValueError(f"Semantic mask {path} contains negative class ids.")
        return array.astype(np.int64, copy=False)
    if mode == "RGBA":
        return array[:, :, 3] > 0
    return grayscale > 127


def _validate_pair(predicted, reference):
    if predicted.shape != reference.shape:
        raise ValueError(
            f"Mask dimensions differ: {predicted.shape} vs {reference.shape}"
        )
    if predicted.ndim != 2:
        raise ValueError("Masks must be two-dimensional.")


def _binary_counts(predicted, reference):
    predicted = np.asarray(predicted, dtype=bool)
    reference = np.asarray(reference, dtype=bool)
    _validate_pair(predicted, reference)
    return {
        "true_positive": int(np.logical_and(predicted, reference).sum()),
        "false_positive": int(np.logical_and(predicted, ~reference).sum()),
        "false_negative": int(np.logical_and(~predicted, reference).sum()),
    }


def _metrics_from_counts(counts):
    tp, fp, fn = (
        counts["true_positive"],
        counts["false_positive"],
        counts["false_negative"],
    )
    union = tp + fp + fn
    dice_denominator = 2 * tp + fp + fn
    return {
        **counts,
        "iou": tp / union if union else 1.0,
        "dice": 2 * tp / dice_denominator if dice_denominator else 1.0,
        "precision": tp / (tp + fp) if (tp + fp) else 0.0,
        "recall": tp / (tp + fn) if (tp + fn) else 0.0,
    }


def metrics(predicted, reference):
    return _metrics_from_counts(_binary_counts(predicted, reference))


def evaluate_pair(prediction_path, reference_path):
    return metrics(load_mask(prediction_path), load_mask(reference_path))


def _read_class_map(class_map):
    if isinstance(class_map, (str, Path)):
        try:
            class_map = json.loads(Path(class_map).read_text())
        except (OSError, json.JSONDecodeError) as error:
            raise ValueError(f"Could not read class map: {error}") from error
    if not isinstance(class_map, dict) or not class_map:
        raise ValueError("A non-empty class-id-to-name mapping is required.")
    try:
        normalized = {int(class_id): str(name) for class_id, name in class_map.items()}
    except (TypeError, ValueError) as error:
        raise ValueError("Class map keys must be integer class ids.") from error
    if len(normalized) != len(class_map):
        raise ValueError("Class map ids must be unique after integer conversion.")
    if any(class_id < 0 or not name for class_id, name in normalized.items()):
        raise ValueError("Class ids must be non-negative and class names non-empty.")
    if len(set(normalized.values())) != len(normalized):
        raise ValueError("Class names in the class map must be unique.")
    return normalized


def semantic_metrics(predicted, reference, class_map, ignored_classes=()):
    _validate_pair(predicted, reference)
    labels = _read_class_map(class_map)
    observed_ids = set(np.unique(predicted).tolist()) | set(np.unique(reference).tolist())
    unknown_ids = observed_ids - set(labels)
    if unknown_ids:
        raise ValueError(f"Mask contains class ids absent from class map: {sorted(unknown_ids)}")
    ignored = {int(class_id) for class_id in ignored_classes}
    per_class = {}
    counts_by_class = {}
    for class_id, name in labels.items():
        if class_id in ignored:
            continue
        counts = _binary_counts(predicted == class_id, reference == class_id)
        counts_by_class[name] = counts
        per_class[name] = _metrics_from_counts(counts)
    result = {
        "per_class": per_class,
        "mean_iou": _mean_defined(per_class, "iou"),
        "mean_dice": _mean_defined(per_class, "dice"),
        "mean_precision": _mean_defined(per_class, "precision"),
        "mean_recall": _mean_defined(per_class, "recall"),
        "counts_by_class": counts_by_class,
    }
    result["image_iou"] = result["mean_iou"]
    result["image_dice"] = result["mean_dice"]
    return result


def _mean_defined(class_metrics, metric):
    values = [
        result[metric]
        for result in class_metrics.values()
        if result["true_positive"] + result["false_positive"] + result["false_negative"] > 0
    ]
    return float(np.mean(values)) if values else None


def _aggregate_counts(per_image_counts):
    total = {"true_positive": 0, "false_positive": 0, "false_negative": 0}
    for counts in per_image_counts:
        for key in total:
            total[key] += counts[key]
    return _metrics_from_counts(total)


def _paired_files(prediction_dir, reference_dir):
    def by_stem(directory):
        paths = sorted(path for path in Path(directory).iterdir() if path.is_file())
        files = {}
        for path in paths:
            if path.stem in files:
                raise ValueError(f"Multiple mask files share filename stem {path.stem!r} in {directory}.")
            files[path.stem] = path
        return files

    predictions = by_stem(prediction_dir)
    references = by_stem(reference_dir)
    common = sorted(set(predictions) & set(references))
    return (
        common,
        predictions,
        references,
        sorted(set(references) - set(predictions)),
        sorted(set(predictions) - set(references)),
    )


def _empty_metrics():
    return {
        "true_positive": 0,
        "false_positive": 0,
        "false_negative": 0,
        "iou": None,
        "dice": None,
        "precision": None,
        "recall": None,
    }


def evaluate_directories(prediction_dir, reference_dir):
    stems, predictions, references, missing_predictions, missing_annotations = _paired_files(
        prediction_dir, reference_dir
    )
    per_image = {
        stem: evaluate_pair(predictions[stem], references[stem]) for stem in stems
    }
    dataset = _aggregate_counts([
        {key: result[key] for key in ("true_positive", "false_positive", "false_negative")}
        for result in per_image.values()
    ]) if per_image else _empty_metrics()
    return {
        "per_image": per_image,
        "dataset": dataset,
        "missing_predictions": missing_predictions,
        "missing_annotations": missing_annotations,
        "paired_image_count": len(stems),
    }


def evaluate_semantic_pair(prediction_path, reference_path, class_map, ignored_classes=()):
    predicted = load_mask(prediction_path, semantic=True)
    reference = load_mask(reference_path, semantic=True)
    return semantic_metrics(predicted, reference, class_map, ignored_classes)


def evaluate_semantic_directories(
    prediction_dir, reference_dir, class_map, ignored_classes=()
):
    labels = _read_class_map(class_map)
    stems, predictions, references, missing_predictions, missing_annotations = _paired_files(
        prediction_dir, reference_dir
    )
    per_image = {
        stem: evaluate_semantic_pair(
            predictions[stem], references[stem], labels, ignored_classes
        )
        for stem in stems
    }
    class_names = [
        name for class_id, name in labels.items()
        if class_id not in {int(value) for value in ignored_classes}
    ]
    class_level = {}
    for name in class_names:
        counts = [result["counts_by_class"][name] for result in per_image.values()]
        class_level[name] = _metrics_from_counts({
            "true_positive": key_sum(counts, "true_positive"),
            "false_positive": key_sum(counts, "false_positive"),
            "false_negative": key_sum(counts, "false_negative"),
        }) if counts else _empty_metrics()
    dataset = {
        "mean_iou": _mean_defined(class_level, "iou"),
        "mean_dice": _mean_defined(class_level, "dice"),
        "mean_precision": _mean_defined(class_level, "precision"),
        "mean_recall": _mean_defined(class_level, "recall"),
    }
    return {
        "per_image": per_image,
        "per_class": class_level,
        "dataset": dataset,
        "missing_predictions": missing_predictions,
        "missing_annotations": missing_annotations,
        "paired_image_count": len(stems),
        "class_map": {str(key): value for key, value in labels.items()},
    }


def key_sum(counts, key):
    return sum(count[key] for count in counts)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pred")
    parser.add_argument("--ref")
    parser.add_argument("--pred-dir")
    parser.add_argument("--ref-dir")
    parser.add_argument("--class-map", help="JSON object mapping semantic integer ids to class names")
    parser.add_argument("--ignore-class", action="append", default=[], type=int)
    parser.add_argument("--output", help="Optional JSON result path; prints to stdout by default")
    args = parser.parse_args()

    if bool(args.pred_dir) != bool(args.ref_dir):
        parser.error("--pred-dir and --ref-dir must be supplied together")
    if args.pred_dir:
        results = (
            evaluate_semantic_directories(
                args.pred_dir, args.ref_dir, args.class_map, args.ignore_class
            )
            if args.class_map
            else evaluate_directories(args.pred_dir, args.ref_dir)
        )
    else:
        if not args.pred or not args.ref:
            parser.error("Supply --pred and --ref, or --pred-dir and --ref-dir")
        results = (
            evaluate_semantic_pair(args.pred, args.ref, args.class_map, args.ignore_class)
            if args.class_map
            else evaluate_pair(args.pred, args.ref)
        )

    rendered = json.dumps(results, indent=2, sort_keys=True)
    print(rendered)
    if args.output:
        Path(args.output).write_text(rendered + "\n")


if __name__ == "__main__":
    main()
