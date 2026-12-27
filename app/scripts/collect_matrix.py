#!/usr/bin/env python3
"""Collect a balanced model matrix, one isolated call per sample."""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path


if __package__:
    from .collect_codex import HISTORICAL_MODELS, MODELS, PAIRS48_MODELS, REFERENCE_OOD_MODELS
else:
    from collect_codex import HISTORICAL_MODELS, MODELS, PAIRS48_MODELS, REFERENCE_OOD_MODELS

COLLECTABLE_MODELS = PAIRS48_MODELS + HISTORICAL_MODELS + REFERENCE_OOD_MODELS
PROJECT = Path(__file__).resolve().parents[1]
COLLECTOR = PROJECT / "scripts" / "collect_codex.py"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--prompt", type=Path, required=True)
    parser.add_argument("--schema", type=Path, default=PROJECT / "schemas/identity-v3.json")
    parser.add_argument("--no-schema", action="store_true")
    parser.add_argument("--allow-prospective", action="store_true",
                        help="legacy compatibility flag; GPT-6.1 Sol is now a registered target")
    parser.add_argument("--codex", help="pin a specific Codex executable for every call")
    parser.add_argument("--run-id", required=True)
    parser.add_argument("--split", choices=("development", "calibration", "holdout", "confirmation"), required=True)
    parser.add_argument("--repeat-start", type=int, required=True)
    parser.add_argument("--repeat-end", type=int, required=True)
    parser.add_argument(
        "--models",
        nargs="+",
        choices=COLLECTABLE_MODELS,
        default=None,
        help="routes to collect; defaults to eleven routes for the 48-pair prompt, ten otherwise",
    )
    args = parser.parse_args()
    if args.repeat_start < 1 or args.repeat_end < args.repeat_start:
        raise SystemExit("invalid repeat range")
    if args.models is None:
        pairs48 = PROJECT / "prompts" / "identity-pairs48-v1.txt"
        args.models = PAIRS48_MODELS if args.prompt.read_bytes() == pairs48.read_bytes() else MODELS
    if len(set(args.models)) != len(args.models):
        raise SystemExit("model routes must be unique")

    output_dir = args.output_dir.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    for repeat in range(args.repeat_start, args.repeat_end + 1):
        processes = {}
        for model in args.models:
            command = [
                sys.executable,
                str(COLLECTOR),
                "--output",
                str(output_dir / f"{model}.jsonl"),
                "--prompt",
                str(args.prompt.resolve()),
                "--split",
                args.split,
                "--repeat",
                str(repeat),
                "--model",
                model,
                "--run-id",
                args.run_id,
            ]
            if args.no_schema:
                command.append("--no-schema")
            else:
                command.extend(["--schema", str(args.schema.resolve())])
            if args.codex:
                command.extend(["--codex", str(Path(args.codex).expanduser().resolve())])
            processes[model] = subprocess.Popen(
                command,
                cwd=PROJECT,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
            )

        batch = {}
        failed = False
        for model, process in processes.items():
            stdout, stderr = process.communicate(timeout=300)
            batch[model] = {
                "return_code": process.returncode,
                "collector": stdout.strip(),
                "stderr_tail": "\n".join(stderr.splitlines()[-4:]),
            }
            failed |= process.returncode != 0
        print(json.dumps({"repeat": repeat, "models": batch}, ensure_ascii=False), flush=True)
        if failed:
            raise SystemExit(f"collection failed in repeat {repeat}")


if __name__ == "__main__":
    main()
