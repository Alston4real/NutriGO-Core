import tempfile
import unittest
from pathlib import Path

import numpy as np
from PIL import Image

from evaluate_iou import (
    evaluate_directories,
    evaluate_semantic_directories,
    metrics,
    semantic_metrics,
)


class SegmentationMetricsTests(unittest.TestCase):
    def test_binary_metrics_and_both_empty_masks(self):
        result = metrics(
            np.array([[1, 1], [0, 0]]),
            np.array([[1, 0], [0, 0]]),
        )
        self.assertEqual(result["true_positive"], 1)
        self.assertEqual(result["false_positive"], 1)
        self.assertEqual(result["false_negative"], 0)
        self.assertEqual(result["iou"], 0.5)
        self.assertEqual(result["dice"], 2 / 3)
        self.assertEqual(metrics(np.zeros((2, 2)), np.zeros((2, 2)))["iou"], 1)

    def test_semantic_scores_use_actual_class_ids(self):
        prediction = np.array([[0, 1, 1, 2]], dtype=np.uint8)
        reference = np.array([[0, 1, 2, 2]], dtype=np.uint8)
        result = semantic_metrics(prediction, reference, {0: "background", 1: "rice", 2: "chicken"})
        self.assertEqual(result["per_class"]["rice"]["iou"], 0.5)
        self.assertEqual(result["per_class"]["chicken"]["iou"], 0.5)
        self.assertAlmostEqual(result["mean_iou"], 2 / 3)
        self.assertAlmostEqual(result["mean_precision"], 5 / 6)
        self.assertAlmostEqual(result["mean_recall"], 5 / 6)

    def test_directory_aggregation_reports_unmatched_files_and_classes(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            predictions = root / "pred"
            references = root / "ref"
            predictions.mkdir()
            references.mkdir()
            Image.fromarray(np.array([[0, 1]], dtype=np.uint8)).save(predictions / "paired.png")
            Image.fromarray(np.array([[0, 1]], dtype=np.uint8)).save(references / "paired.png")
            Image.fromarray(np.array([[0, 1]], dtype=np.uint8)).save(predictions / "unannotated.png")
            Image.fromarray(np.array([[0, 1]], dtype=np.uint8)).save(references / "missing-pred.png")

            binary = evaluate_directories(predictions, references)
            self.assertEqual(binary["paired_image_count"], 1)
            self.assertEqual(binary["missing_annotations"], ["unannotated"])
            self.assertEqual(binary["missing_predictions"], ["missing-pred"])
            semantic = evaluate_semantic_directories(
                predictions, references, {0: "background", 1: "rice"}
            )
            self.assertEqual(semantic["per_class"]["rice"]["iou"], 1)
            self.assertEqual(semantic["dataset"]["mean_iou"], 1)

    def test_dimension_mismatch_and_unknown_class_are_rejected(self):
        with self.assertRaisesRegex(ValueError, "dimensions differ"):
            metrics(np.zeros((2, 2)), np.zeros((3, 2)))
        with self.assertRaisesRegex(ValueError, "absent from class map"):
            semantic_metrics(np.array([[3]]), np.array([[0]]), {0: "background"})

    def test_unmatched_empty_directories_have_no_performance_score(self):
        with tempfile.TemporaryDirectory() as temporary:
            predictions = Path(temporary) / "pred"
            references = Path(temporary) / "ref"
            predictions.mkdir()
            references.mkdir()
            result = evaluate_directories(predictions, references)
            self.assertEqual(result["paired_image_count"], 0)
            self.assertIsNone(result["dataset"]["iou"])

    def test_corrupt_mask_image_is_rejected(self):
        from evaluate_iou import load_mask

        with tempfile.TemporaryDirectory() as temporary:
            invalid = Path(temporary) / "invalid.png"
            invalid.write_bytes(b"not an image")
            with self.assertRaisesRegex(ValueError, "Invalid mask image"):
                load_mask(invalid)


if __name__ == "__main__":
    unittest.main()
