# VeriFiling Evaluation Harness

Reproducible benchmark for **NVIDIA Nemotron 3.5 Super VL** (`nvidia/Nemotron-3.5-Super-VL`) on **Nebius Token Factory**.

## Setup

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r eval/requirements.txt
```

## Run

```bash
# Dry run against bundled SEC filing visual pages (no API key needed)
python3 eval/run_eval.py --dataset bundled --dry-run

# Live run on Nebius Token Factory (requires NEBIUS_API_KEY)
export NEBIUS_API_KEY=your_key_here
python3 eval/run_eval.py --dataset bundled
python3 eval/run_eval.py --dataset financebench --limit 25
```

Outputs are written to `eval/results/` with per-item accuracy, latency (ms), prompt/completion tokens, and estimated USD cost at Nebius Token Factory pricing ($0.30/1M input, $0.90/1M output).
