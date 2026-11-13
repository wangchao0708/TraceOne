import json
import unittest
from collections import Counter
from pathlib import Path

from traceone.current import identify_text_current
from traceone.optimized import identify_text_optimized

ROOT = Path(__file__).resolve().parents[1]


class CurrentReleaseTests(unittest.TestCase):
    def test_frozen_decisions_and_same_response_baseline(self):
        rows = [json.loads(line) for line in
                (ROOT / "data/public/confirmation-current-v1.jsonl").read_text().splitlines()]
        evidence = json.loads((ROOT / "data/confirmation-current-v1-evaluation.json").read_text())
        self.assertEqual(len(rows), 120)
        self.assertEqual(len(evidence["decisions"]), len(rows))
        correct, baseline, calls = Counter(), Counter(), Counter()
        for row, decision in zip(rows, evidence["decisions"]):
            self.assertNotIn("thread_id", row)
            self.assertNotIn("stderr_tail", row)
            self.assertEqual(row["sample_id"], decision["sample_id"])
            self.assertEqual(row["runtime"], evidence["provenance"]["runtime"])
            result = identify_text_current(row["text"])
            prior = identify_text_optimized(row["text"])
            self.assertEqual((result.label, result.status), (decision["label"], decision["status"]))
            expected = row["requested_model"]
            calls[expected] += 1
            correct[expected] += result.label == expected
            baseline[expected] += prior.label == expected
        self.assertEqual((sum(correct.values()), sum(baseline.values())), (117, 76))
        self.assertEqual(len(calls), 8)
        for model in calls:
            self.assertEqual(calls[model], 15)
            self.assertGreaterEqual(correct[model], max(14, baseline[model]))
        self.assertEqual(correct["gpt-6.1-terra"], 14)

    def test_incomplete_grid_stays_unknown(self):
        result = identify_text_current('{"numbers": [[1, 2, 3]]}')
        self.assertEqual((result.status, result.label), ("unknown", None))
