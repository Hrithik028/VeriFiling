# VeriFiling — Multimodal Financial & Corporate Filing Visual Audit Agent

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![Nebius Token Factory](https://img.shields.io/badge/Nebius-Token%20Factory-7C3AED)](https://tokenfactory.nebius.com/)
[![NVIDIA Nemotron 3.5 Super VL](https://img.shields.io/badge/NVIDIA-Nemotron%203.5%20Super%20VL-76B900)](https://tokenfactory.nebius.com/)
[![Tavily Live Grounding](https://img.shields.io/badge/Tavily-Advanced%20Search-2563EB)](https://tavily.com/)
[![Composio OAuth Actions](https://img.shields.io/badge/Composio-GitHub%20%7C%20Slack%20%7C%20Sheets-F59E0B)](https://composio.dev/)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)

**VeriFiling** is an open-source multimodal financial and corporate filing visual audit agent built for the **Nebius AI Builder Hackathon** (*Built on NVIDIA accelerated computing*).

Instead of losing layout structure in text-only OCR or RAG pipelines, VeriFiling renders filing pages visually, uses **NVIDIA Nemotron 3.5 Super VL** via direct **Nebius Token Factory** API calls to extract structured financial claims with normalized bounding-box citations across tables, bar charts, and footnotes, cross-checks every claim against live SEC filings and earnings releases via **Tavily**, and pushes human-approved findings into **GitHub Issues**, **Slack**, or **Google Sheets** via **Composio**.

![VeriFiling Interactive Visual Audit Workspace — NVIDIA FY2025 Form 10-K Exhibit](./docs/screenshots/workspace-nvda.png)

---

## Why VeriFiling?

Financial analysts, auditors, and compliance teams deal with dense visual filings where critical numbers live inside multi-column tables, stacked charts, and fine-print footnotes:

1. **Text-only pipelines miss visual contradictions:** A footnote claiming *"FY2025 GAAP gross margin declined to 71.2%"* directly contradicts the Item 7 summary table (`75.0%`) on the same page — a failure mode that layout-unaware text chunking routinely misses.
2. **Static PDFs go stale immediately:** Internal memos and investor decks cite outdated revenue figures without checking newer 10-K/10-Q filings or earnings releases.
3. **Findings stall in copy-paste workflows:** Even after an analyst spots a discrepancy, filing an issue, alerting Slack, and logging a compliance row is manual and error-prone.

VeriFiling solves all three end to end in a single visual workspace — and runs on **$0 idle infrastructure** (pay-per-token Nebius Token Factory inference + browser-side PDF.js rendering + free-tier Vercel hosting).

---

## Visual Walkthrough

### 1. Multimodal Visual Extraction & Region Overlays
Upload any PDF (up to 3 pages rendered client-side via `pdfjs-dist`), PNG, or JPG — or test immediately on 3 bundled public-domain SEC EDGAR exhibits (**NVIDIA FY2025 10-K**, **3M FY2018 10-K**, **Apple FY2024 10-K**). Clicking any visual bounding box highlights the corresponding verified claim card, and vice versa.

![3M Company FY2018 Form 10-K Cash Flows — FinanceBench Aligned Exhibit](./docs/screenshots/workspace-3m-financebench.png)

### 2. Human-in-the-Loop Composio Action Previews
Before writing anything to an external workspace, VeriFiling opens an editable **Composio Action Preview** modal showing the exact Markdown issue body, Slack alert, or Google Sheets row (`Audit_Log!A:C`), with one-click OAuth authorization via Composio v3.

![Composio Action Preview Modal — GitHub Issue Export](./docs/screenshots/composio-preview.png)

---

## Architecture

```mermaid
flowchart LR
    U[PDF / PNG / JPG Filing] --> PDF[Client-Side PDF.js\nPage-to-PNG Renderer]
    PDF --> NF[Nebius Token Factory API\nDirect OpenAI-Compatible Endpoint\nnvidia/Nemotron-3.5-Super-VL]
    NF --> C[Structured Claims + Normalized\nVisual Bounding Boxes + Conflict Notes]
    C --> TV[Tavily Search API\nsearch_depth: advanced\nLive SEC & Earnings Grounding]
    TV --> V[Nemotron Verdict Synthesis\nVERIFIED / DISCREPANCY / OUTDATED / UNVERIFIED]
    V --> UI[Interactive Visual Audit Workspace\nBidirectional Region Highlighting & Filters]
    UI --> CP[Composio OAuth v3 Sessions\nHuman Preview -> GitHub / Slack / Google Sheets]
```

### Pipeline Stages
1. **Visual Ingestion (`src/components/FilingUploader.tsx`):** Converts uploaded PDF pages to PNGs directly in the browser using `pdfjs-dist` (zero server-side PDF dependencies).
2. **Vision-Language Extraction (`src/lib/nebius.ts`):** Calls `https://api.tokenfactory.nebius.com/v1/chat/completions` directly with `nvidia/Nemotron-3.5-Super-VL` (supporting configurable `enable_thinking` reasoning) to extract structured claims, reported figures, periods, region bounding boxes (`x, y, width, height`), and targeted search queries.
3. **Live Web Grounding (`src/lib/tavily.ts`):** Queries `https://api.tavily.com/search` (`search_depth: "advanced"`) for each extracted claim to fetch corroborating or contradicting SEC EDGAR filings and official earnings releases.
4. **Verdict Synthesis (`src/lib/nebius.ts`):** Synthesizes each claim + live Tavily evidence into `VERIFIED`, `DISCREPANCY`, `OUTDATED`, or `UNVERIFIED` with confidence scores, concise rationale, and clickable source URLs.
5. **Connected Actions (`src/lib/composio.ts`):** Authorizes user accounts via Composio v3 (`/connected_accounts/link`) and executes human-confirmed actions via `/tools/execute/{slug}`.

---

## Nebius & Partner Technologies

| Partner / Platform | Exact Model / Endpoint | Code Location | Role in VeriFiling |
| --- | --- | --- | --- |
| **Nebius Token Factory** | `https://api.tokenfactory.nebius.com/v1` (direct API, no third-party router) | `src/lib/nebius.ts`, `eval/run_eval.py` | Hosted pay-per-token VLM inference (`$0.30/1M` input, `$0.90/1M` output) + live token/cost telemetry |
| **NVIDIA** | `nvidia/Nemotron-3.5-Super-VL` (C-RADIO vision encoder, 1M context, `enable_thinking`) | `src/lib/nebius.ts`, `eval/run_eval.py` | Multimodal table/chart/footnote extraction, visual bounding-box grounding, and verdict synthesis |
| **Tavily** | `https://api.tavily.com/search` (`search_depth: "advanced"`) | `src/lib/tavily.ts` | Live web verification against SEC EDGAR filings and official earnings releases |
| **Composio** | `https://backend.composio.dev/api/v3` (`GITHUB_CREATE_AN_ISSUE`, `SLACK_SENDS_A_MESSAGE_TO_A_SLACK_CHANNEL`, `GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND`) | `src/lib/composio.ts`, `src/app/api/composio/*` | OAuth account linking and human-approved export of audit reports to GitHub, Slack, and Google Sheets |

---

## Bundled Public-Domain SEC Corpus & Verification Status

VeriFiling ships with **3 public-domain SEC EDGAR visual exhibits** (`public/samples/`) so judges and developers can test the complete workflow immediately in **Interactive Demo Mode** without needing API keys:

| Sample Exhibit | Filing Source | Visual Elements | Audit Scenarios Covered | Live Tavily Grounding |
| --- | --- | --- | --- | --- |
| **NVIDIA Corporation (FY2025)** | SEC Form 10-K MD&A Summary | Multi-year revenue/margin table + Data Center bar chart + Footnote 4 | 2 `VERIFIED` claims + 1 `DISCREPANCY` (Footnote 4 margin contradiction: 71.2% vs 75.0%) | Verified (`3/3` claims, 3 live sources each incl. `sec.gov`) |
| **3M Company (FY2018)** | SEC Form 10-K Cash Flows (*FinanceBench* aligned) | Investing/Operating Cash Flow table + 3-year CapEx chart | 2 `VERIFIED` claims (`$1,577M` CapEx, `$6,439M` Operating Cash Flow) | Verified (`2/2` claims, 3 live sources each incl. `sec.gov` 10-K) |
| **Apple Inc. (FY2024)** | SEC Form 10-K Disaggregated Revenue | Segment revenue table + Services mix chart + internal memo note | 2 `VERIFIED` claims + 1 `OUTDATED` internal memo figure | Verified (`3/3` claims, 3 live sources each) |

### Verified Checks
- **TypeScript & Production Build:** `npm run typecheck`, `npm run build` — passing
- **Automated Unit Tests:** `npm test` — `7/7` Vitest tests passing (JSON extraction, token cost estimation, Google Sheets range formatting, access-token verification, sliding-window rate limiter)
- **Live Tavily Grounding:** `8/8` bundled SEC claims verified against `https://api.tavily.com/search` (`search_depth: "advanced"`, 1.9–3.3s latency per query)
- **End-to-End Browser UI:** Verified sample switching, bidirectional visual overlay selection, claim filtering, custom PNG upload, and Composio action preview modals

---

## Reproducible Evaluation Harness (`eval/`)

`eval/run_eval.py` benchmarks `nvidia/Nemotron-3.5-Super-VL` on Nebius Token Factory against both the bundled SEC visual exhibits and [`PatronusAI/financebench`](https://huggingface.co/datasets/PatronusAI/financebench), logging accuracy, average latency, and estimated Token Factory cost to `eval/results/`.

```bash
# Install Python evaluation dependencies
pip install -r eval/requirements.txt

# Offline harness sanity check (no API key required)
python3 eval/run_eval.py --dataset bundled --dry-run

# Live Nemotron 3.5 Super VL evaluation on Nebius Token Factory
export NEBIUS_API_KEY="your-nebius-key"
python3 eval/run_eval.py --dataset bundled
python3 eval/run_eval.py --dataset financebench --limit 25
```

---

## Security & Quota Controls (Optional for Public Live Deployments)

When deploying publicly with live provider keys, VeriFiling includes built-in protection in `src/lib/guard.ts`:

- **Access-Token Gate (`VERIFILING_ACCESS_TOKEN`):** When configured, live `/api/audit` and `/api/composio/*` requests require a matching `x-verifiling-token` or `Authorization: Bearer <token>` header (verified with `crypto.timingSafeEqual`). The UI automatically reveals a *"Live access token"* input when `/api/health` reports `accessTokenRequired: true`.
- **Per-IP Sliding-Window Rate Limiting:** Protects shared API quotas (`VERIFILING_AUDIT_RATE_LIMIT`, default `10`/hour; `VERIFILING_COMPOSIO_RATE_LIMIT`, default `20`/hour; `VERIFILING_RATE_WINDOW_MS`, default `3600000`) and returns `HTTP 429` with `Retry-After`.
- **Always-Open Demo Mode:** Demo audits (`forceDemo: true` or unconfigured provider keys) remain accessible without a token so judges can explore the app immediately.

---

## API Reference

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/health` | `GET` | Reports active mode (`demo` or `live`), configured model/base URL, `accessTokenRequired`, and provider status (`nebius`, `tavily`, `composio`) |
| `/api/audit` | `POST` | Runs visual claim extraction (`nvidia/Nemotron-3.5-Super-VL`), live `Tavily` search grounding, and verdict synthesis (or returns bundled Demo Mode reports) |
| `/api/composio/connect` | `POST` | Creates a Composio v3 OAuth link URL for `github`, `slack`, or `googlesheets` |
| `/api/composio/execute` | `POST` | Executes a human-confirmed Composio action (`GITHUB_CREATE_AN_ISSUE`, `SLACK_SENDS_A_MESSAGE_TO_A_SLACK_CHANNEL`, or `GOOGLESHEETS_SPREADSHEETS_VALUES_APPEND`) |

---

## Quick Start (Local)

```bash
git clone https://github.com/Hrithik028/VeriFiling.git
cd VeriFiling
npm install
cp .env.example .env.local
# Add NEBIUS_API_KEY, TAVILY_API_KEY, and optionally COMPOSIO_API_KEY
npm run dev
```

Open `http://localhost:3000`. Even with no API keys set, VeriFiling launches immediately in **Interactive Demo Mode**.

### Verification Commands

```bash
npm run typecheck
npm test
npm run build
python3 eval/run_eval.py --dataset bundled --dry-run
```

---

## $0 Deployment (Vercel Free Tier)

1. Import `Hrithik028/VeriFiling` into [Vercel](https://vercel.com/new).
2. Add environment variables from `.env.example`:
   - `NEBIUS_API_KEY` (from [Nebius Token Factory](https://tokenfactory.nebius.com/))
   - `TAVILY_API_KEY` (from [Tavily](https://app.tavily.com/))
   - Optional: `COMPOSIO_API_KEY` + `COMPOSIO_*_AUTH_CONFIG_ID`
   - Recommended for public demos: `VERIFILING_ACCESS_TOKEN`
3. Deploy — client-side `pdfjs-dist` rendering and pay-per-token Nebius Token Factory calls keep idle hosting cost at **$0**.

---

## Project Structure

```text
VeriFiling/
├── docs/screenshots/        # UI walkthrough screenshots embedded in README
├── eval/                    # Python benchmark harness (bundled SEC + FinanceBench)
├── public/samples/          # Public-domain SEC EDGAR visual filing exhibits
├── src/
│   ├── app/
│   │   ├── api/             # /api/health, /api/audit, /api/composio/{connect,execute}
│   │   └── page.tsx         # Interactive visual audit workspace
│   ├── components/          # DocumentViewer, ClaimCard, ComposioModal, FilingUploader
│   └── lib/                 # nebius.ts, tavily.ts, composio.ts, guard.ts, samples.ts, types.ts
├── .env.example             # Provider & security configuration template
└── LICENSE                  # MIT License
```

## License

MIT — see [`LICENSE`](./LICENSE).
