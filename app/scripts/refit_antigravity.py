"""Rebuild the seven-route Gemini asset with the pinned TraceAGY training code.

Only normalized development inputs are used. See docs/antigravity.en.md for
the upstream revision and the reference numerical environment.
"""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import sys

import numpy as np
from sklearn.feature_extraction import DictVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'dist/data/pairs48-gemini-v1.json'
EXTRA = ROOT / 'data/public/development-helium-v1.jsonl'
SEED = 20261201


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def train(upstream, base_path=BASE, extra_path=EXTRA):
    sys.path.insert(0, str(upstream / "scripts"))
    import train_pairs48 as agy

    base = json.loads(base_path.read_bytes())
    extra = list(map(json.loads, extra_path.read_bytes().splitlines()))
    original = base['legacy']['rank']
    routes = base['routes'] + ['gemini-helium-low']
    points = original['points'] + [r['point'] for r in extra]
    labels = original['labels'] + [r['route'] for r in extra]
    assert all(len(p['number']) == len(p['brand']) == 48 for p in points)
    assert len(set(tuple(p['number'] + p['brand']) for p in points)) == len(points)
    assert len(points) == len(labels) and set(labels) == set(routes)
    mix, lam, ratio = original['params']
    alpha = base['expanded']['alpha']
    # Archived Codex development references provide cross-platform negatives.
    # The public confirmation and Claude rows never enter fitting.
    repo = base_path.parents[2]
    codex = repo / 'dist/data/pairs48-v1.json'
    astra = repo / 'data/public/development-astra63-v1.jsonl'
    negatives_from_codex = json.loads(codex.read_bytes())['expanded']['rank']['refs']
    negatives_from_codex.extend({k: row[k] for k in ('brand', 'number')}
                                for row in map(json.loads, astra.read_bytes().splitlines())
                                if row['route'] == 'gpt-6.3-astra')
    # First reject responses whose joint feature pattern favors Codex.
    def features(point):
        row = Counter()
        for k, value in agy.extract_sparse_features(point, 'joint'):
            row[k] += value
        return row

    encoder = DictVectorizer()
    matrix = encoder.fit_transform([features(pt) for pt in points + negatives_from_codex])
    keep = np.asarray((matrix > 0).sum(axis=0)).ravel() >= 2
    binary = LogisticRegression(class_weight='balanced', solver='liblinear', random_state=1,
                                C=1, max_iter=1000)
    binary.fit(matrix[:, keep], [1] * len(points) + [0] * len(negatives_from_codex))
    platform_guard = dict(intercept=float(binary.intercept_[0]), cutoff=0,
                          weights=dict(zip(encoder.get_feature_names_out()[keep],
                                           np.round(binary.coef_[0], 8).tolist())))
    kernel = agy.precompute_bn(points)
    all_ids = np.arange(len(points))
    targets = np.array([routes.index(r) for r in labels])
    folds = list(StratifiedKFold(5, shuffle=True, random_state=SEED).split(all_ids, targets))

    def fit(ids, classes, expanded):
        pts = [points[i] for i in ids]
        labs = [labels[i] for i in ids]
        sub = tuple(m[np.ix_(ids, ids)] for m in kernel)
        if expanded:
            return agy.build_expanded_rank(pts, labs, classes, mix, lam, 1.0, precomputed=sub)
        return agy.build_legacy_rank(pts, labs, classes, mix, lam, ratio, precomputed=sub)

    def branch(expanded):
        def score(rank, pt):
            if expanded:
                return agy.eval_expanded_point(rank, alpha, pt)
            return agy.eval_legacy_point(rank, pt)

        pos, neg, omitted = [], [], []
        hits = Counter()
        for tr, va in folds:
            book = agy.prepare_rank_book(fit(tr, routes, expanded))
            for i in va:
                pred, _, features = score(book, points[i])
                correct = pred == targets[i]
                (pos if correct else neg).append(features)
                hits[labels[i]] += int(correct)
        for j, held in enumerate(routes):
            other = [r for r in routes if r != held]
            book = agy.prepare_rank_book(fit(all_ids[targets != j], other, expanded))
            omitted.extend(score(book, points[i])[2] for i in all_ids[targets == j])
        rank = fit(all_ids, routes, expanded)
        book = agy.prepare_rank_book(rank)
        synthetic = agy.make_synthetic_ood(points, max(60, len(points) // 3), seed=SEED)
        negatives = neg + omitted + [score(book, pt)[2] for pt in synthetic]
        negatives.extend(score(book, pt)[2] for pt in negatives_from_codex)
        guard = agy.fit_guard_logistic(pos, negatives, omitted, C_val=0.5,
                                      min_id_recall=0.97 if expanded else 0.99)
        print("expanded" if expanded else "legacy", "development", dict(hits),
              "threshold", guard['threshold'], flush=True)
        return dict(rank=rank, guard=guard), hits

    first, first_hits = branch(False)
    second, second_hits = branch(True)
    first.update(pairs=[], profiles=[dict(Counter(p["brand"][j] for p in points)) for j in range(48)])
    second.update(alpha=alpha)
    return dict(schema=base['schema'], ranges=base['ranges'], routes=routes, legacy=first,
                expanded=second, pair_checks=[], strict=None, casefold=base['casefold'],
                platform_guard=platform_guard,
                training_summary=dict(total_samples=len(points), by_route=dict(Counter(labels)),
                                      cv_folds=5, legacy_hits=dict(first_hits), expanded_hits=dict(second_hits),
                                      source_digests={p.name: sha(p) for p in (base_path, extra_path, codex, astra)}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--traceagy", type=Path, required=True, help="Local pinned TraceAGY checkout")
    parser.add_argument("--output", type=Path, required=True, help="New output file")
    args = parser.parse_args()
    if args.output.exists():
        parser.error("Use a new output path to preserve frozen artifacts")
    asset = train(args.traceagy.resolve())
    with args.output.open('x', encoding='utf-8') as out:
        json.dump(asset, out, ensure_ascii=False, separators=(',', ':'))
    print("SHA-256", sha(args.output))
