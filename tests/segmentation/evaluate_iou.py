import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image


def load_mask(path):
    image = Image.open(path)
    if image.mode == "RGBA":
        array = np.array(image)
        return array[:, :, 3] > 0
    array = np.array(image.convert("L"))
    return array > 127


def metrics(predicted, reference):
    if predicted.shape != reference.shape:
        raise ValueError(
            f"Mask dimensions differ: {predicted.shape} vs {reference.shape}"
        )

    tp = int(np.logical_and(predicted, reference).sum())
    fp = int(np.logical_and(predicted, ~reference).sum())
    fn = int(np.logical_and(~predicted, reference).sum())

    union = tp + fp + fn
    iou = tp / union if union else 1.0
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    dice_denominator = 2 * tp + fp + fn
    dice = 2 * tp / dice_denominator if dice_denominator else 1.0

    return {
        "true_positive": tp,
        "false_positive": fp,
        "false_negative": fn,
        "iou": iou,
        "dice": dice,
        "precision": precision,
        "recall": recall,
    }


def evaluate_pair(prediction_path, reference_path):
    return metrics(load_mask(prediction_path), load_mask(reference_path))


def evaluate_directories(prediction_dir, reference_dir):
    predicted_files = {path.stem: path for path in Path(prediction_dir).glob("*") if path.is_file()}
    reference_files = {path.stem: path for path in Path(reference_dir).glob("*") if path.is_file()}
    missing_predictions = sorted(set(reference_files) - set(predicted_files))
    missing_references = sorted(set(predicted_files) - set(reference_files))
    if missing_predictions or missing_references:
        raise ValueError(
            f"Mask pairs do not match; missing predictions={missing_predictions}, "
            f"missing references={missing_references}"
        )
    per_class = {}
    aggregate = {"true_positive": 0, "false_positive": 0, "false_negative": 0}
    for stem in sorted(reference_files):
        result = evaluate_pair(predicted_files[stem], reference_files[stem])
        per_class[stem] = result
        aggregate["true_positive"] += result["true_positive"]
        aggregate["false_positive"] += result["false_positive"]
        aggregate["false_negative"] += result["false_negative"]
    tp = aggregate["true_positive"]
    fp = aggregate["false_positive"]
    fn = aggregate["false_negative"]
    union = tp + fp + fn
    aggregate.update({
        "iou": tp / union if union else 1.0,
        "dice": 2 * tp / (2 * tp + fp + fn) if (2 * tp + fp + fn) else 1.0,
        "precision": tp / (tp + fp) if (tp + fp) else 0.0,
        "recall": tp / (tp + fn) if (tp + fn) else 0.0,
    })
    return {"per_class": per_class, "dataset": aggregate}


def print_result(result):
    print("\nNUTRIGO SEGMENTATION EVALUATION")
    print("--------------------------------")
    if "per_class" in result:
        for name, metrics_result in result["per_class"].items():
            print(f"{name}: " + json.dumps(metrics_result, sort_keys=True))
        print("dataset: " + json.dumps(result["dataset"], sort_keys=True))
    else:
        print(json.dumps(result, indent=2, sort_keys=True))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--pred")
    parser.add_argument("--ref")
    parser.add_argument("--pred-dir")
    parser.add_argument("--ref-dir")
    parser.add_argument("--output", default="iou_results.json")
    args = parser.parse_args()

    if args.pred_dir or args.ref_dir:
        if not args.pred_dir or not args.ref_dir:
            parser.error("--pred-dir and --ref-dir must be supplied together")
        results = evaluate_directories(args.pred_dir, args.ref_dir)
    else:
        if not args.pred or not args.ref:
            parser.error("Supply --pred and --ref, or --pred-dir and --ref-dir")
        results = evaluate_pair(args.pred, args.ref)

    print_result(results)
    Path(args.output).write_text(json.dumps(results, indent=2))
