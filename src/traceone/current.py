"""Frozen one-response classifier for current Codex Low reasoning routes."""
from __future__ import annotations

from dataclasses import replace
from functools import lru_cache
from importlib.resources import files
import json
import re
import unicodedata

import numpy as np

from .fingerprint import load_bank
from .optimized import analyzable_response, identify_text_optimized, load_optimized
from .parsing import parse_grid_response

TERRA = "gpt-6.1-terra"
SOL = "gpt-6.1-sol"
ASTRA = "gpt-6-astra"
LUNA = "gpt-5.6-luna"
RIVALS = {"gpt-5.6-terra", ASTRA, SOL, "gpt-6-sol"}
RELATED = {TERRA, SOL, ASTRA}
_NUMBERS = re.compile(r'\s*\{\s*"numbers"\s*:\s*([\s\S]*?)\s*\}\s*')
_WORD = re.compile(r'(?<=[\[,])\s*([^\s\[\],{}"\-\d]+)\s*(?=[,\]])')
_EXPRESSION = re.compile(r"(?<=[\[,])\s*[1-9][0-9]{0,2}\s*-\s*[1-9][0-9]{0,2}(?=\s*[,\]])")


def _recover(text):
    try:
        json.loads(text)
        return text
    except ValueError:
        pass
    match = _NUMBERS.fullmatch(text)
    if match is None:
        return text
    body = match[1]
    try:
        grid = json.loads(f"[{body}]")
    except ValueError:
        grid = []
    if len(grid) == 9 and all(isinstance(row, list) and len(row) == 35
                              and all(type(n) is int for n in row) for row in grid):
        return '{"numbers":[' + body + ']}'
    removed = 0

    def discard(match):
        nonlocal removed
        word = match[1]
        if word in {"null", "false", "true"} or not all(unicodedata.category(c)[0] in "LM" for c in word):
            return match[0]
        removed += 1
        return "null"

    body = _WORD.sub(discard, body)
    if not 1 <= removed <= 9:
        return text
    try:
        grid = json.loads(body)
    except ValueError:
        return text
    if (isinstance(grid, list) and len(grid) == 9 and
            all(isinstance(row, list) and 25 <= len(row) <= 45
                and all(type(n) is int or n is None for n in row) for row in grid)):
        return '{"numbers":' + body + '}'
    return text


def _summary(text, counts):
    payload = json.loads(text)
    grid = payload["numbers"] if isinstance(payload, dict) else payload
    rows = [np.array([n if type(n) is int and 1 <= n <= 355 else 0 for n in row]) for row in grid]
    values = np.arange(1, 356)
    total = counts.sum()
    mean = counts @ values / total
    coverage, jump_bins, reversals, crossings = [], [], [], []
    for row in rows:
        valid = row > 0
        coverage.append(np.unique(row[valid]).size / valid.sum())
        pair = valid[:-1] & valid[1:]
        steps = np.diff(row)
        jump_bins.extend(np.minimum(np.abs(steps[pair]) * 16 // 355, 15))
        reversals.extend((steps[:-1] * steps[1:] < 0)[pair[:-1] & pair[1:]])
        high = row > 178
        crossings.extend((high[:-1] != high[1:])[pair])
    if not jump_bins or not reversals:
        return None
    expected = total / 355
    return np.r_[
        np.count_nonzero(counts) / total, np.mean(coverage), np.std(coverage), mean / 355,
        np.sqrt(counts @ np.square(values - mean) / total) / 355, counts[1::2].sum() / total,
        np.mean(reversals), np.mean(crossings),
        np.sqrt(np.bincount(jump_bins, minlength=16) / len(jump_bins)),
        np.sqrt(np.bincount((values - 1) * 16 // 355, weights=counts, minlength=16) / total),
        np.sqrt(np.bincount(values % 10, weights=counts, minlength=10) / total),
        np.mean(np.square(counts - expected) / expected),
    ]


def _distance(point, entry):
    distance = np.square(np.asarray(entry["references"]) - point).sum(1)
    return np.partition(distance, 2)[:3].mean()


def _local_ratios(vector, profile, entries):
    if vector is None:
        return np.full(len(entries), np.inf)
    point = (vector - profile["center"]) / profile["scale"]
    return np.asarray([_distance(point, e) / e["ceiling"] for e in entries])


def _count_scores(counts, probability):
    return (np.log(probability) @ counts).max(axis=1) / counts.sum()


def _gap(scores, index):
    return scores[index] - np.max(np.delete(scores, index))


@lru_cache(maxsize=1)
def _assets():
    profile = json.loads(files("traceone").joinpath("data/codex_low_current.json").read_text(encoding="utf-8"))
    profile["extension"] = json.loads(files("traceone").joinpath("data/codex_low_gpt62.json").read_text(encoding="utf-8"))
    return load_bank(), load_optimized(), profile


def _kernel_choice(base, kernel):
    if kernel.label == TERRA and base.label in (None, "gpt-5.6-terra", ASTRA, SOL, "gpt-6-sol"):
        return TERRA
    if kernel.label == ASTRA and base.label in (None, SOL):
        return ASTRA
    if kernel.label == SOL and base.label is None:
        return SOL
    if base.label is None and kernel.label is not None and kernel.label == base.adapter.label:
        return kernel.label
    return base.label


def _frequency_choice(label, counts, profile, models):
    terra = models.index(TERRA)
    luna = models.index(LUNA)
    if label != TERRA:
        evidence = {}
        for name, branch in profile["terra"]["branches"].items():
            probabilities = np.asarray(branch["probability"])
            if name == "count":
                scores = counts @ np.log(probabilities).T / counts.sum()
            else:
                present = counts > 0
                scores = (present @ np.log(probabilities).T + (~present) @ np.log1p(-probabilities).T) / len(counts)
            evidence[name] = scores[terra] >= branch["min_score"] - 1e-12 and _gap(scores, terra) > branch["min_gap"] + 1e-12
        if evidence["presence"] and (label is None or evidence["count"]):
            label = TERRA
    if label is None:
        for branch in profile["luna"]["branches"]:
            scores = counts @ np.log(branch["probability"]).T / counts.sum()
            if scores[luna] < branch["min_score"] - 1e-12 or _gap(scores, luna) <= branch["min_gap"] + 1e-12:
                break
        else:
            label = LUNA
    if label is not None and label not in RELATED:
        return label
    allowed = {LUNA} if label is None else RELATED - {label}
    for branch in profile["mixture"]["branches"]:
        scores = _count_scores(counts, branch["probability"])
        winner = int(scores.argmax())
        model = models[winner]
        if model not in allowed:
            return label
        floor, gap = branch["thresholds"][model]
        if scores[winner] < floor - 1e-12 or _gap(scores, winner) <= gap + 1e-12:
            return label
        allowed = {model}
    return model


def _terra_choice(label, rank, counts, vector, profile, models):
    target = models.index(TERRA)
    for name in ("correction", "abstention"):
        stage = profile[name]
        rivals = RIVALS if name == "correction" else RIVALS | {None, "gpt-5.6-sol"}
        if label not in rivals or rank > (1 if label is None else 2):
            continue
        if name == "correction":
            branches = [(p, -np.inf) for p in stage["probabilities"]]
        else:
            branches = [(b["p"], b["minimum_terra_score"]) for b in stage["branches"]]
        for p, floor in branches:
            scores = _count_scores(counts, p)
            if scores.argmax() != target or (label is None and scores[target] < floor):
                break
        else:
            radii = _local_ratios(vector, stage, [stage["support"][model] for model in models])
            if radii[target] <= (1.1 if label is None else 1) and radii[target] < np.delete(radii, target).min():
                return TERRA
    return label


def _recover_abstention(counts, numbers, vector, ranking, profile, models):
    if vector is None:
        return None
    radii = _local_ratios(vector, profile, profile["support"])
    nearest = int(radii.argmin())
    if nearest != int(np.argmax(ranking)):
        return None
    route = models[nearest]
    if route == SOL and radii[nearest] <= 1:
        values = np.asarray(numbers)
        if values.std() > 0 and np.corrcoef(values[:-2], values[2:])[0, 1] <= profile["sol_lag_ceiling"]:
            return route
    if radii[nearest] > (1.2 if route == SOL else 1.35):
        return None
    for branch in profile["branches"]:
        scores = _count_scores(counts, branch["p"])
        if scores.argmax() != nearest or scores[nearest] < branch["floors"][nearest] - 1e-12:
            return None
    return route


def _identify_v040(text, bank, baseline, profile):
    published = identify_text_optimized(text, bank=bank, artifact=baseline)
    effective = _recover(text)
    base = identify_text_optimized(effective, bank=bank, artifact=baseline) if effective != text else published
    kernel = identify_text_optimized(effective, bank=bank, artifact=profile["head"])
    label = _kernel_choice(base, kernel)
    if analyzable_response(effective):
        models = profile["mixture"]["models"]
        numbers = parse_grid_response(effective).numbers
        counts = np.bincount(numbers, minlength=356)[1:]
        vector = _summary(effective, counts)
        label = _frequency_choice(label, counts, profile, models)
        if label is not None and label != published.label:
            support = profile["envelope"]["routes"].get(label)
            if support is None:
                return published
            radius = _local_ratios(vector, profile["envelope"], [support])[0]
            if radius > 1 + 1e-12 * max(1, support["ceiling"]) / support["ceiling"]:
                label = None
        scores = kernel.adapter.adapter_scores
        ranking = [scores.get(m, -np.inf) for m in models]
        rank = 1 + sum(score > scores[TERRA] for score in scores.values())
        label = _terra_choice(label, rank, counts, vector, profile, models)
        if label is None:
            label = _recover_abstention(counts, numbers, vector, ranking, profile["joint"], models)
    source = published if label == published.label else kernel
    same_label = label == source.label
    return replace(
        source,
        status="identified" if label is not None else "unknown", label=label,
        support_passed=label is not None,
        support_distance=source.support_distance if same_label else None,
        support_threshold=source.support_threshold if same_label else None,
        support_p_value=source.support_p_value if same_label else None,
        support_path=source.support_path if same_label else "current_agreement" if label else "optimized_rejected",
    )


def _has_single_grid(text):
    try:
        value = json.loads(text, object_pairs_hook=tuple)
    except ValueError:
        return False
    return isinstance(value, tuple) and len(value) == 1 and value[0][0] == "numbers"


def _bounded_repair(text):
    raw = text.rstrip()
    if not raw.lstrip().startswith("{"):
        return None
    if raw.endswith("]"):
        candidate = raw + "}"
        if _has_single_grid(candidate) and analyzable_response(candidate):
            return candidate, "outer_brace"
    if re.search(r"\]\s*}\Z", raw):
        candidate = raw[:-1] + "]}"
        if _has_single_grid(candidate) and analyzable_response(candidate):
            return candidate, "outer_array_end"
    try:
        json.loads(raw)
    except ValueError:
        candidate, discarded = _EXPRESSION.subn("null", raw)
        if discarded == 1 and _has_single_grid(candidate):
            parsed = parse_grid_response(candidate)
            if len(parsed.numbers) == 314 and len(parsed.errors) == 1 and parsed.errors[0].endswith("_not_integer"):
                return candidate, "malformed_expression"
    return None


def _frequency_evidence(counts, fusion):
    return [(np.asarray(branch) @ counts).max(axis=1) / counts.sum()
            for branch in fusion["logProfiles"]]


def _repair_result(text, method, assets, fusion, original):
    bank, baseline, profile = assets
    result = _identify_v040(text, *assets)
    models = profile["mixture"]["models"]
    if result.label not in models:
        return original
    target = models.index(result.label)
    counts = np.bincount(parse_grid_response(text).numbers, minlength=356)[1:]
    for scores, floors in zip(_frequency_evidence(counts, fusion), fusion["repairFloors"]):
        if scores.argmax() != target or scores[target] < floors[target] - 1e-12:
            return original
    joint = profile["joint"]
    radii = _local_ratios(_summary(text, counts), joint, joint["support"])
    if radii.argmin() != target or radii[target] > 1:
        return original
    kernel = identify_text_optimized(text, bank=bank, artifact=profile["head"])
    scores = kernel.adapter.adapter_scores
    if not scores or max(scores, key=scores.get) != result.label:
        return original
    if method == "malformed_expression":
        historical = identify_text_optimized(text, bank=bank, artifact=baseline)
        if kernel.label != result.label or historical.label != result.label:
            return original
    outer = result.adapter.outer_guard
    outer = replace(outer, format_compliant=False, parse_errors=(*outer.parse_errors, method))
    return replace(result, adapter=replace(result.adapter, outer_guard=outer))


def _fusion_result(text, assets, fusion, original):
    bank, baseline, profile = assets
    effective = _recover(text)
    parsed = parse_grid_response(effective)
    if not parsed.valid:
        return original
    counts = np.bincount(parsed.numbers, minlength=356)[1:]
    kernel = identify_text_optimized(effective, bank=bank, artifact=profile["head"])
    history = identify_text_optimized(effective, bank=bank, artifact=baseline)
    models = profile["mixture"]["models"]
    joint = profile["joint"]
    closeness = -np.log1p(_local_ratios(_summary(effective, counts), joint, joint["support"]))
    first, second = _frequency_evidence(counts, fusion)
    blocks = [np.array([head.adapter.adapter_scores.get(m, 0.) for m in models])
              for head in (kernel, history)] + [first, second, closeness]
    gaps = [[_gap(block, i) for i in range(len(models))] for block in blocks]
    inputs = np.column_stack([*blocks, *gaps])
    center, scale, weights = map(np.asarray, fusion["ranking"])
    scores = (np.clip((inputs - center) / scale, -6, 6) * weights[:, :-1]).sum(1) + weights[:, -1]
    target = int(scores.argmax())
    label = models[target]
    if (label not in fusion["eligible"] or first[target] < fusion["minima"][0][target] - 1e-12
            or second[target] < fusion["minima"][1][target] - 1e-12):
        return original
    candidates = kernel.adapter.outer_guard.candidates
    axes = ("fused_score", "marginal_score", "profile_similarity")
    inside = [c for c in candidates if c.model in models]
    outside = [c for c in candidates if c.model not in models]
    inner = np.array([max(getattr(c, name) for c in inside) for name in axes])
    outer = np.array([max(getattr(c, name) for c in outside) for name in axes])
    inputs = np.r_[scores[target], _gap(scores, target), first[target], second[target],
                   closeness[target], _gap(closeness, target), np.arange(len(models)) == target,
                   inner, outer, inner - outer]
    center, scale, weights = map(np.asarray, fusion["guard"])
    support = np.clip((inputs - center) / scale, -6, 6) @ weights[:-1] + weights[-1]
    if support <= fusion["thresholds"][target] + fusion["reserve"] + 1e-12:
        return original
    return replace(original, label=label, status="identified", support_passed=True,
                   support_distance=None, support_threshold=None, support_p_value=None,
                   support_path="current_agreement")


def _identify_v041(text, *, response_format="grid", guard=None):
    """Return a locally computed route decision using the frozen current profile."""
    if response_format != "grid":
        raise ValueError("current profile requires a 9x35 grid")
    assets = _assets()
    profile = assets[2]
    original = _identify_v040(text, *assets)
    fusion = profile["originalFusion"]
    if original.label is not None:
        return original
    repaired = _bounded_repair(text)
    if repaired is not None:
        return _repair_result(*repaired, assets, fusion, original)
    return _fusion_result(text, assets, fusion, original)


def _extension_response(text):
    cleaned = re.sub(r"(?<=[\[\],\s])\u200b+(?=[0-9])", "", text)
    if cleaned != text and analyzable_response(cleaned):
        return cleaned, "invisible_separator"
    effective = _recover(text)
    if analyzable_response(effective):
        return effective, "legacy_recovery" if effective != text else None
    repaired = _bounded_repair(text)
    return repaired if repaired else (effective, None)


def identify_text_current(text, *, response_format="grid", guard=None):
    """Identify current routes with calibrated 6.2 frequency and support checks."""
    original = _identify_v041(text, response_format=response_format, guard=guard)
    bank, _, profile = _assets()
    extension = profile["extension"]
    effective, repair = _extension_response(text)
    result = identify_text_optimized(effective, bank=bank, artifact=extension["head"])
    joint = extension.get("joint_support")
    label = result.adapter.label if joint else result.label
    if label not in extension["new_models"]:
        return original
    parent_result = _identify_v041(effective) if effective != text else original
    if parent_result.label not in extension["parent_routes"][label]:
        return original
    target = extension["models"].index(label)
    parsed = parse_grid_response(effective)
    counts = np.bincount(parsed.numbers, minlength=356)[1:]
    frequency_scores = [float(counts @ np.log(branch["probability"][target]) / len(parsed.numbers))
                        for branch in extension["frequency"]]
    if joint:
        if result.adapter.adapter_margin <= 1e-12:
            return original
        entry = joint[label]
        values = [result.support_distance, *(-value for value in frequency_scores),
                  -result.adapter.adapter_margin]
        if extension.get("parent_conflict"):
            conflict = max(0., (parent_result.adapter.adapter_margin or 0.)-result.adapter.adapter_margin)
            values.append(conflict if parent_result.label == ASTRA else 0.)
        statistic = float(np.max((np.asarray(values)-entry["center"])/entry["scale"]))
        if not np.isfinite(statistic) or statistic > entry["threshold"]+1e-12:
            return original
        statistic = max(0., statistic)
        p = (1+sum(value >= statistic-1e-12 for value in entry["calibration"]))/(len(entry["calibration"])+1)
        result = replace(result, label=label, status="identified", support_passed=True,
                         support_distance=statistic, support_threshold=entry["threshold"], support_p_value=p)
    else:
        for score, branch in zip(frequency_scores, extension["frequency"]):
            if score < branch["floors"][target] - 1e-12:
                return original
    if repair:
        outer = result.adapter.outer_guard
        raw = parse_grid_response(text)
        outer = replace(outer, format_compliant=False, parse_errors=(*raw.errors, repair))
        result = replace(result, adapter=replace(result.adapter, outer_guard=outer))
    return replace(result, support_path="gpt62_joint" if joint else "gpt62_extension")
