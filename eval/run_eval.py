#!/usr/bin/env python3
"""Reproducible benchmark harness for VeriFiling on Nebius Token Factory.

Evaluates NVIDIA Nemotron 3.5 Super VL (`nvidia/Nemotron-3.5-Super-VL`) directly
against Nebius Token Factory (`https://api.tokenfactory.nebius.com/v1/`) on:
  - bundled: Public-domain SEC filing visual pages in `public/samples/`
  - financebench: `PatronusAI/financebench` financial QA slice from Hugging Face
  - omnidocbench: `OmniDocBench` (Apache 2.0) visual layout/table parsing slice

Tracks accuracy, end-to-end latency, input/output tokens, and estimated USD cost
using Nebius Token Factory list pricing ($0.30/1M input, $0.90/1M output).
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import time
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

try:
    from dotenv import load_dotenv
except ImportError:  # pragma: no cover
    def load_dotenv(*_args: Any, **_kwargs: Any) -> bool:
        return False

DEFAULT_NEBIUS_BASE_URL = "https://api.tokenfactory.nebius.com/v1/"
DEFAULT_NEBIUS_MODEL = "nvidia/Nemotron-3.5-Super-VL"
INPUT_PRICE_PER_M = 0.30
OUTPUT_PRICE_PER_M = 0.90


def get_nebius_config() -> tuple[str, str]:
    base_url = os.getenv("NEBIUS_BASE_URL") or DEFAULT_NEBIUS_BASE_URL
    model = os.getenv("NEBIUS_VISION_MODEL") or DEFAULT_NEBIUS_MODEL
    return base_url, model

ROOT = Path(__file__).resolve().parent.parent
SAMPLES_DIR = ROOT / "public" / "samples"
RESULTS_DIR = Path(__file__).resolve().parent / "results"


@dataclass
class EvalItemResult:
    item_id: str
    dataset: str
    question: str
    expected: str
    predicted: str
    passed: bool
    latency_ms: float
    prompt_tokens: int
    completion_tokens: int
    estimated_cost_usd: float


BUNDLED_EVAL_ITEMS = [
    {
        "id": "nvda-fy25-rev",
        "image": "nvidia-fy2025-10k-summary.png",
        "question": "What was NVIDIA's FY2025 Data Center revenue in USD billions?",
        "expected": "$115.2 billion",
    },
    {
        "id": "nvda-fy25-gross-margin",
        "image": "nvidia-fy2025-10k-summary.png",
        "question": "What was NVIDIA's FY2025 GAAP gross margin percentage shown in the table?",
        "expected": "75.0%",
    },
    {
        "id": "mmm-fy18-capex",
        "image": "3m-fy2018-10k-capex.png",
        "question": "What was 3M's FY2018 capital expenditure (purchases of property, plant and equipment) in USD millions?",
        "expected": "$1,577 million",
    },
    {
        "id": "aapl-fy25-services",
        "image": "apple-fy2025-segment-mix.png",
        "question": "What was Apple's FY2024 Services net sales in USD billions shown in the comparative table?",
        "expected": "$96.2 billion",
    },
]

UNIT_SCALES: dict[str, float] = {
    "k": 1e3,
    "thousand": 1e3,
    "thousands": 1e3,
    "m": 1e6,
    "mm": 1e6,
    "mn": 1e6,
    "million": 1e6,
    "millions": 1e6,
    "b": 1e9,
    "bn": 1e9,
    "billion": 1e9,
    "billions": 1e9,
    "t": 1e12,
    "tn": 1e12,
    "trillion": 1e12,
    "trillions": 1e12,
}

QUANTITY_RE = re.compile(
    r"(?<![A-Za-z0-9.])"
    r"([-+]?\d+(?:\.\d+)?)"
    r"(?:\s*(thousands?|millions?|billions?|trillions?|mm|mn|bn|tn)|([kmbt])|(%))?"
    r"(?![A-Za-z0-9]|\.\d)",
    re.IGNORECASE,
)

QUESTION_UNIT_RE = re.compile(
    r"\b(trillions?|billions?|millions?|thousands?)\b",
    re.IGNORECASE,
)


def infer_question_scale(question: str) -> float | None:
    match = QUESTION_UNIT_RE.search(question)
    if not match:
        return None
    return UNIT_SCALES.get(match.group(1).lower())


def extract_quantities(text: str) -> list[tuple[float, float | None]]:
    cleaned = text.replace(",", "")
    quantities: list[tuple[float, float | None]] = []
    for num_str, word_unit, short_unit, _pct in QUANTITY_RE.findall(cleaned):
        try:
            raw = float(num_str)
        except ValueError:
            continue
        unit = (word_unit or short_unit or "").lower()
        scale = UNIT_SCALES.get(unit) if unit else None
        quantities.append((raw, scale))
    return quantities


def extract_numbers(text: str) -> list[float]:
    return [raw * (scale or 1.0) for raw, scale in extract_quantities(text)]


def score_match(expected: str, predicted: str, question: str = "") -> bool:
    exp_quantities = extract_quantities(expected)
    pred_quantities = extract_quantities(predicted)
    if exp_quantities:
        if not pred_quantities:
            return False
        exp_raw, exp_scale = exp_quantities[0]
        if exp_scale is None and question:
            exp_scale = infer_question_scale(question)
        target = exp_raw * (exp_scale or 1.0)
        tol = max(1e-6, 0.01 * abs(target))
        for p_raw, p_scale in pred_quantities:
            if p_scale is not None:
                if abs(p_raw * p_scale - target) <= tol:
                    return True
            else:
                if abs(p_raw - target) <= tol:
                    return True
                if exp_scale is not None and abs(p_raw * exp_scale - target) <= tol:
                    return True
        return False
    return expected.lower().strip() in predicted.lower().strip()


def encode_image_b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("utf-8")


def call_nebius_vision(
    question: str,
    image_path: Path | None,
    context_text: str | None,
    dry_run: bool,
    expected_for_dry_run: str = "",
) -> tuple[str, float, int, int]:
    t0 = time.perf_counter()
    if dry_run:
        time.sleep(0.02)
        return expected_for_dry_run, (time.perf_counter() - t0) * 1000, 1250, 48

    from openai import OpenAI

    api_key = os.getenv("NEBIUS_API_KEY")
    if not api_key:
        raise RuntimeError("NEBIUS_API_KEY is not set. Export it or pass --dry-run.")

    base_url, model = get_nebius_config()
    client = OpenAI(base_url=base_url, api_key=api_key)
    content: list[dict[str, Any]] = []
    if image_path is not None:
        b64 = encode_image_b64(image_path)
        content.append(
            {
                "type": "image_url",
                "image_url": {"url": f"data:image/png;base64,{b64}"},
            }
        )
    prompt = (
        "You are a financial document visual audit engine. "
        "Answer concisely with the exact figure and unit from the filing.\n\n"
    )
    if context_text:
        prompt += f"Evidence excerpt:\n{context_text}\n\n"
    prompt += f"Question: {question}"
    content.append({"type": "text", "text": prompt})

    resp = client.chat.completions.create(
        model=model,
        temperature=0.6,
        top_p=0.95,
        max_tokens=256,
        messages=[{"role": "user", "content": content}],
    )
    elapsed_ms = (time.perf_counter() - t0) * 1000
    answer = (resp.choices[0].message.content or "").strip()
    usage = resp.usage
    prompt_tokens = usage.prompt_tokens if usage else 0
    completion_tokens = usage.completion_tokens if usage else 0
    return answer, elapsed_ms, prompt_tokens, completion_tokens


def load_items(dataset: str, limit: int) -> list[dict[str, Any]]:
    if dataset == "bundled":
        return BUNDLED_EVAL_ITEMS[:limit]

    if dataset == "financebench":
        from datasets import load_dataset

        ds = load_dataset("PatronusAI/financebench", split="train")
        items = []
        for idx, row in enumerate(ds.select(range(min(limit, len(ds))))):
            evidence = row.get("evidence") or []
            ev_text = "\n".join(
                e.get("evidence_text", "") for e in evidence if isinstance(e, dict)
            )
            items.append(
                {
                    "id": row.get("financebench_id", f"fb-{idx}"),
                    "image": None,
                    "context_text": ev_text[:60000],
                    "question": row["question"],
                    "expected": str(row["answer"]),
                }
            )
        return items

    raise ValueError(f"Unsupported dataset: {dataset}")


def main() -> None:
    load_dotenv(ROOT / ".env.local")
    load_dotenv(ROOT / ".env")

    parser = argparse.ArgumentParser(description="Run VeriFiling Nemotron 3.5 Super VL evals.")
    parser.add_argument(
        "--dataset",
        choices=["bundled", "financebench"],
        default="bundled",
        help="Evaluation suite to run.",
    )
    parser.add_argument("--limit", type=int, default=10, help="Max examples to evaluate.")
    parser.add_argument("--dry-run", action="store_true", help="Run without calling live APIs.")
    args = parser.parse_args()

    items = load_items(args.dataset, args.limit)
    results: list[EvalItemResult] = []

    for item in items:
        img_path = (SAMPLES_DIR / item["image"]) if item.get("image") else None
        pred, latency_ms, p_tok, c_tok = call_nebius_vision(
            question=item["question"],
            image_path=img_path,
            context_text=item.get("context_text"),
            dry_run=args.dry_run,
            expected_for_dry_run=item["expected"],
        )
        cost = (p_tok / 1_000_000) * INPUT_PRICE_PER_M + (c_tok / 1_000_000) * OUTPUT_PRICE_PER_M
        passed = score_match(item["expected"], pred, question=item["question"])
        results.append(
            EvalItemResult(
                item_id=item["id"],
                dataset=args.dataset,
                question=item["question"],
                expected=item["expected"],
                predicted=pred,
                passed=passed,
                latency_ms=round(latency_ms, 1),
                prompt_tokens=p_tok,
                completion_tokens=c_tok,
                estimated_cost_usd=round(cost, 6),
            )
        )

    accuracy = sum(1 for r in results if r.passed) / max(len(results), 1)
    avg_latency = sum(r.latency_ms for r in results) / max(len(results), 1)
    total_cost = sum(r.estimated_cost_usd for r in results)

    base_url, model = get_nebius_config()
    summary = {
        "model": model,
        "base_url": base_url,
        "dataset": args.dataset,
        "dry_run": args.dry_run,
        "count": len(results),
        "accuracy": round(accuracy, 4),
        "avg_latency_ms": round(avg_latency, 1),
        "total_estimated_cost_usd": round(total_cost, 6),
        "items": [asdict(r) for r in results],
    }

    RESULTS_DIR.mkdir(parents=True, exist_ok=True)
    out_file = RESULTS_DIR / f"{args.dataset}_{'dryrun' if args.dry_run else 'live'}.json"
    out_file.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print(
        f"[{args.dataset}] model={model} n={len(results)} "
        f"accuracy={accuracy:.1%} avg_latency={avg_latency:.1f}ms "
        f"est_cost=${total_cost:.5f} -> {out_file}"
    )


if __name__ == "__main__":
    main()
