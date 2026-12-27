# VeriFiling — Multimodal Financial & Corporate Filing Visual Audit Agent

**VeriFiling** is an open-source multimodal audit agent built for the **Nebius AI Builder Hackathon**. It inspects dense visual corporate filings (SEC 10-K/10-Q tables, revenue charts, and footnotes) using **NVIDIA Nemotron 3.5 Super VL** on **Nebius Token Factory**, cross-checks extracted claims against live public sources via **Tavily**, and pushes human-approved audit findings into **GitHub Issues**, **Slack**, or **Google Sheets** via **Composio**.

## Architecture

```mermaid
flowchart LR
    U[PDF / Image Filing] --> PDF[Client-Side PDF.js Page Renderer]
    PDF --> NF[Nebius Token Factory API\nnvidia/Nemotron-3.5-Super-VL]
    NF --> C[Structured Claims + Visual Regions + Conflict Notes]
    C --> TV[Tavily Search API\nLive SEC & Earnings Grounding]
    TV --> V[Nemotron Verdict Synthesis\nVERIFIED / DISCREPANCY / OUTDATED]
    V --> UI[Interactive Visual Audit Workspace]
    UI --> CP[Composio OAuth Sessions\nPreview -> GitHub / Slack / Sheets]
```

## Nebius & Partner Technologies Used

- **Nebius Token Factory (`https://api.tokenfactory.nebius.com/v1/`):** Direct OpenAI-compatible API calls in `src/lib/nebius.ts` and `eval/run_eval.py` (no third-party router).
- **NVIDIA Nemotron 3.5 Super VL (`nvidia/Nemotron-3.5-Super-VL`):** Used for multimodal vision-language extraction across financial tables, bar charts, and footnotes (with configurable `enable_thinking` reasoning) and structured verdict synthesis.
- **Tavily (`https://api.tavily.com/search`):** Used in `src/lib/tavily.ts` with `search_depth: "advanced"` to retrieve live corroborating or contradicting public filings and earnings releases for every extracted claim.
- **Composio (`src/lib/composio.ts`):** Uses Composio OAuth connections (`/api/composio/connect`) and tool execution (`/api/composio/execute`) with a human-in-the-loop preview modal for `GITHUB_CREATE_AN_ISSUE`, `SLACK_SENDS_A_MESSAGE_TO_A_SLACK_CHANNEL`, and `GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND`.

## Quick Start (Local)

```bash
git clone https://github.com/Hrithik028/VeriFiling.git
cd VeriFiling
npm install
cp .env.example .env.local
# Add NEBIUS_API_KEY, TAVILY_API_KEY, and optionally COMPOSIO_API_KEY
npm run dev
```

Open `http://localhost:3000`. Even without API keys configured, VeriFiling runs in **Interactive Demo Mode** with 3 bundled public-domain SEC EDGAR filing exhibits (`NVDA FY2025 10-K`, `3M FY2018 10-K`, `AAPL FY2024 10-K`) so you can inspect visual region overlays, citations, and Composio action previews immediately.

## Reproducible Evaluation Harness (`eval/`)

Benchmark `nvidia/Nemotron-3.5-Super-VL` on Nebius Token Factory against the bundled SEC visual exhibits and `PatronusAI/financebench`:

```bash
python3 eval/run_eval.py --dataset bundled --dry-run
# With NEBIUS_API_KEY set:
python3 eval/run_eval.py --dataset bundled
python3 eval/run_eval.py --dataset financebench --limit 25
```

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```

## License

MIT — see [`LICENSE`](./LICENSE).
