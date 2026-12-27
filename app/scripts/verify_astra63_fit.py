"""Optional offline refit of the GPT-6.3 Astra detector. No network or blind data."""

from collections import Counter
import json
from pathlib import Path

import numpy as np
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold


ROOT = Path(__file__).resolve().parents[1]
TARGET = "gpt-6.3-astra"


def features(point):
    values = Counter()
    for i, (brand, n) in enumerate(zip(point["brand"], point["number"], strict=True)):
        values[f"b{i}:{brand}"] = 1
        if n:
            values[f"n{n}"] += 0.45
            values[f"d{i}:{n % 10}"] = 0.32
            values[f"x{i}:{n}"] = 0.48
            values[f"t{i}:{n // 30}"] = 0.28
    return values


def fit(points, labels):
    encoder = DictVectorizer()
    matrix = encoder.fit_transform([features(row) for row in points])
    keep = np.array((matrix > 0).sum(axis=0)).ravel() >= 3
    estimator = LogisticRegression(
        C=1, class_weight="balanced", solver="liblinear", max_iter=500, random_state=63
    )
    estimator.fit(matrix[:, keep], labels)
    weights = dict(zip(encoder.get_feature_names_out()[keep], np.round(estimator.coef_[0], 7)))
    refs = [point["brand"] for point, label in zip(points, labels) if label]
    return estimator.intercept_[0], weights, refs


def accept(model, row, gate):
    bias, weights, refs = model
    margin = bias + sum(weights.get(k, 0) * v for k, v in features(row).items())
    matches = [sum(x == y for x, y in zip(row["brand"], ref)) for ref in refs]
    return (sum(bool(x) for x in row["number"]) >= gate["minimumNumbers"]
            and margin >= gate["margin"]
            and sum(sorted(matches)[-3:]) >= 3 * gate["minimumBrands"])


def main():
    bank = json.loads((ROOT / "dist/data/pairs48-v1.json").read_bytes())["expanded"]["rank"]
    gate = json.loads((ROOT / "dist/data/astra63-v1.json").read_bytes())
    path = ROOT / "data/public/development-astra63-v1.jsonl"
    added = list(map(json.loads, path.read_bytes().splitlines()))
    points = bank["refs"] + added
    labels = np.array([r == TARGET for r in bank["labels"] + [p["route"] for p in added]])
    assert len(added) == 63 and len(points) == 878 and labels.sum() == 32
    bias, weights, refs = fit(points, labels)
    assert refs == gate["refs"] and weights.keys() == gate["weights"].keys()
    np.testing.assert_allclose(bias, gate["intercept"], rtol=0, atol=1e-6)
    np.testing.assert_allclose(list(weights.values()), [gate["weights"][k] for k in weights], rtol=0, atol=1e-6)
    predictions = np.zeros_like(labels)
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=6301)
    for train, test in folds.split(points, labels):
        model = fit([points[i] for i in train], labels[train])
        predictions[test] = [accept(model, points[i], gate) for i in test]
    print(f"Refit verified. Development only: {sum(predictions & labels)}/32 hits, "
          f"{sum(predictions & ~labels)}/846 false accepts.")


if __name__ == "__main__":
    main()
