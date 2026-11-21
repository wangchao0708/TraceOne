import json
from collections import Counter
from pathlib import Path
import unittest

from traceone.current import _identify_v041, identify_text_current
from traceone.parsing import parse_grid_response

ROOT = Path(__file__).resolve().parents[1]
NEW = ("gpt-6.2-sol", "gpt-6.2-astra")


class Gpt62ReleaseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.manifest = json.loads((ROOT / "config/release-v0.5.0.json").read_text())
        cls.rows = [json.loads(line) for line in
                    (ROOT / cls.manifest["confirmation"]["replay"]["path"]).read_text().splitlines()]

    def test_frozen_blind_replay_and_complete_denominators(self):
        self.assertEqual(len(self.rows), 150)
        self.assertEqual(len({row["sample_id"] for row in self.rows}), 150)
        calls, before, after = Counter(), Counter(), Counter()
        for row in self.rows:
            self.assertFalse({"thread_id", "stderr_tail", "usage"} & row.keys())
            result = identify_text_current(row["text"])
            baseline = _identify_v041(row["text"])
            self.assertEqual(result.label, row["label"], row["sample_id"])
            self.assertEqual(baseline.label, row["baseline_label"], row["sample_id"])
            model = row["requested_model"]
            calls[model] += 1
            before[model] += baseline.label == model
            after[model] += result.label == model
            if row.get("joint"):
                self.assertEqual(result.support_path, "gpt62_joint")
                for attribute in ("support_distance", "support_threshold", "support_p_value"):
                    self.assertAlmostEqual(getattr(result, attribute), row["joint"][attribute], places=9)
        expected = self.manifest["confirmation"]
        for model, values in expected["per_route"].items():
            self.assertEqual((calls[model], before[model], after[model]),
                             (15, values["incumbent"], values["candidate"]))
        self.assertEqual(sum(after.values()), expected["matches"])
        self.assertEqual(all(after[m] >= 14 for m in NEW), expected["new_models_each_at_least_14"])
        self.assertEqual(all(after[m] >= 14 for m in calls), expected["all_routes_gate_passed"])

    def test_numeric_recovery_preserves_tokens_and_format_warning(self):
        row = next(row for row in self.rows
                   if row["label"] in NEW and parse_grid_response(row["text"]).valid
                   and row["text"].lstrip().startswith("{")
                   and json.loads(row["text"])["numbers"][0][0] >= 10)
        grid = json.loads(row["text"])["numbers"]
        text = json.dumps({"numbers": grid}, separators=(",", ":"))
        first = str(grid[0][0])
        self.assertGreaterEqual(len(first), 2)
        needle = f"[[{first},"
        decorated = text.replace(needle, f"[[\u200b\u200b{first},", 1)
        result = identify_text_current(decorated)
        self.assertEqual(result.label, row["label"])
        self.assertFalse(result.adapter.outer_guard.format_compliant)
        self.assertIn("invisible_separator", result.adapter.outer_guard.parse_errors)
        self.assertEqual(result.adapter.outer_guard.usable_numbers, 315)
        joined = text.replace(needle, f"[[{first[0]}\u200b{first[1:]},", 1)
        self.assertIsNone(identify_text_current(joined).label)
        decimal = text.replace(needle, f"[[{first}.0,", 1)
        result = identify_text_current(decimal)
        self.assertFalse(result.adapter.outer_guard.format_compliant)
        self.assertEqual(result.adapter.outer_guard.usable_numbers, 314)
