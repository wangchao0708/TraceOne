import json
import unittest
from collections import Counter
from pathlib import Path

from traceone.current import _assets, _identify_v040, _identify_v041, identify_text_current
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
            result = _identify_v040(row["text"], *_assets())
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

    def test_v041_replays_all_frozen_decisions(self):
        manifest = json.loads((ROOT / "config/release-v0.4.1.json").read_text())
        rows = [json.loads(line) for line in
                (ROOT / manifest["confirmation"]["replay"]["path"]).read_text().splitlines()]
        self.assertEqual(len(rows), 120)
        calls, before, after = Counter(), Counter(), Counter()
        repairs = []
        for row in rows:
            self.assertEqual(set(row), {"sample_id", "requested_model", "text", "baseline_label", "label"})
            incumbent = _identify_v040(row["text"], *_assets())
            result = _identify_v041(row["text"])
            self.assertEqual(incumbent.label, row["baseline_label"], row["sample_id"])
            self.assertEqual(result.label, row["label"], row["sample_id"])
            model = row["requested_model"]
            calls[model] += 1
            before[model] += incumbent.label == model
            after[model] += result.label == model
            if incumbent.label != result.label:
                repairs.append((model, incumbent.label, result.label))
                parsed = result.adapter.outer_guard
                self.assertFalse(parsed.format_compliant)
                self.assertIn("outer_brace", parsed.parse_errors)
                self.assertEqual(parsed.usable_numbers, 314)
        self.assertEqual(repairs, [("gpt-5.6-luna", None, "gpt-5.6-luna")])
        for model, expected in manifest["confirmation"]["per_route"].items():
            self.assertEqual((calls[model], before[model], after[model]),
                             (expected["calls"], expected["incumbent"], expected["candidate"]))
