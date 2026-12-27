import { SampleFiling } from "./types";

export const SAMPLE_FILINGS: SampleFiling[] = [
  {
    id: "nvidia-fy2025-10k",
    title: "NVIDIA Corporation — FY2025 Form 10-K MD&A Exhibit",
    company: "NVIDIA Corporation",
    ticker: "NVDA",
    filingPeriod: "FY2025 (Ended Jan 26, 2025)",
    imagePath: "/samples/nvidia-fy2025-10k-summary.png",
    description:
      "Public-domain SEC 10-K revenue & margin summary table, Data Center bar chart, and an internal draft footnote with a gross-margin discrepancy.",
    demoReport: {
      id: "demo-nvda-fy25",
      documentTitle: "NVIDIA Corporation — FY2025 Form 10-K MD&A Exhibit",
      company: "NVIDIA Corporation",
      filingPeriod: "FY2025",
      mode: "demo",
      model: "nvidia/Nemotron-3.5-Super-VL",
      provider: "Nebius Token Factory",
      createdAt: "2026-12-28T00:00:00.000Z",
      executiveSummary:
        "Verified 3 core FY2025 revenue and margin figures against SEC EDGAR filings and earnings releases. Flagged 1 high-severity discrepancy in Footnote 4 claiming GAAP gross margin declined to 71.2%, which directly contradicts both the Item 7 table (75.0%) and official FY2025 results.",
      metrics: {
        latencyMs: 2480,
        promptTokens: 2140,
        completionTokens: 612,
        estimatedCostUsd: 0.001193,
        tavilyQueries: 4,
      },
      claims: [
        {
          id: "nvda-1",
          company: "NVIDIA Corporation",
          metric: "FY2025 Data Center Revenue",
          reportedValue: "$115.2B (+142.5% YoY)",
          period: "FY2025",
          sourceType: "chart",
          pageNumber: 1,
          region: { x: 5, y: 49, w: 90, h: 27 },
          quote:
            "Data Center Revenue rose from $47.5B in FY2024 to $115.2B in FY2025 (+142.5% YoY).",
          verificationQuery:
            "NVIDIA FY2025 Form 10-K Data Center revenue 115.2 billion",
          status: "VERIFIED",
          confidence: 0.98,
          liveValue: "$115.2 billion (FY2025 10-K)",
          explanation:
            "Matches NVIDIA's FY2025 Form 10-K and Q4 FY2025 earnings release reporting $115.2B in full-year Data Center revenue.",
          sources: [
            {
              title: "NVIDIA Announces Financial Results for Fourth Quarter and Fiscal 2025",
              url: "https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2025",
              snippet:
                "Full-year Data Center revenue rose 142% to a record $115.2 billion; total fiscal 2025 revenue was $130.5 billion.",
            },
            {
              title: "SEC EDGAR — NVIDIA Corporation Form 10-K (FY2025)",
              url: "https://www.sec.gov/edgar/browse/?CIK=0001045810",
              snippet:
                "Consolidated revenue for fiscal year ended January 26, 2025 reached $130,497 million.",
            },
          ],
        },
        {
          id: "nvda-2",
          company: "NVIDIA Corporation",
          metric: "FY2025 Consolidated Revenue",
          reportedValue: "$130.5B (+114.2% YoY)",
          period: "FY2025",
          sourceType: "table",
          pageNumber: 1,
          region: { x: 5, y: 31, w: 90, h: 7 },
          quote: "Total Consolidated Revenue: $130.5B in FY2025 vs $60.9B in FY2024.",
          verificationQuery:
            "NVIDIA FY2025 total revenue 130.5 billion 10-K",
          status: "VERIFIED",
          confidence: 0.99,
          liveValue: "$130.5 billion",
          explanation:
            "Corroborated by NVIDIA's audited FY2025 Form 10-K ($130,497M total revenue, up 114% YoY).",
          sources: [
            {
              title: "NVIDIA Announces Financial Results for Fourth Quarter and Fiscal 2025",
              url: "https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2025",
              snippet:
                "For fiscal 2025, revenue was $130.5 billion, up 114% from a year ago.",
            },
          ],
        },
        {
          id: "nvda-3",
          company: "NVIDIA Corporation",
          metric: "FY2025 GAAP Gross Margin (Footnote Claim)",
          reportedValue: "71.2% (claimed YoY decline)",
          period: "FY2025",
          sourceType: "footnote",
          pageNumber: 1,
          region: { x: 5, y: 78, w: 90, h: 12 },
          quote:
            "Draft Deck Note (Unverified): Prior investor briefing stated FY2025 GAAP gross margin declined year-over-year to 71.2%.",
          verificationQuery:
            "NVIDIA FY2025 GAAP gross margin 75.0 percent 10-K",
          internalConsistencyNote:
            "Contradicts the consolidated table on the same page, which reports FY2025 GAAP gross margin of 75.0% (+230 bps YoY).",
          status: "DISCREPANCY",
          confidence: 0.97,
          liveValue: "75.0% GAAP Gross Margin (FY2025)",
          explanation:
            "Footnote 4 misstates full-year GAAP gross margin as 71.2% (a decline). Both the Item 7 table and SEC 10-K confirm full-year FY2025 GAAP gross margin expanded +230 bps to 75.0%.",
          sources: [
            {
              title: "NVIDIA Announces Financial Results for Fourth Quarter and Fiscal 2025",
              url: "https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-fourth-quarter-and-fiscal-2025",
              snippet:
                "GAAP gross margin for fiscal 2025 was 75.0%, up from 72.7% in fiscal 2024.",
            },
          ],
        },
      ],
    },
  },
  {
    id: "3m-fy2018-10k",
    title: "3M Company — FY2018 Form 10-K Cash Flows (FinanceBench Aligned)",
    company: "3M Company",
    ticker: "MMM",
    filingPeriod: "FY2018 (Ended Dec 31, 2018)",
    imagePath: "/samples/3m-fy2018-10k-capex.png",
    description:
      "Public-domain 3M Cash Flow statement & 3-year CapEx visual chart aligned with PatronusAI/financebench evaluation item #03029.",
    demoReport: {
      id: "demo-3m-fy18",
      documentTitle: "3M Company — FY2018 Form 10-K Cash Flows",
      company: "3M Company",
      filingPeriod: "FY2018",
      mode: "demo",
      model: "nvidia/Nemotron-3.5-Super-VL",
      provider: "Nebius Token Factory",
      createdAt: "2026-12-28T00:00:00.000Z",
      executiveSummary:
        "All extracted FY2018 capital expenditure and operating cash flow figures match 3M's audited SEC Form 10-K and FinanceBench ground truth ($1,577M CapEx; $6,439M operating cash flow).",
      metrics: {
        latencyMs: 2120,
        promptTokens: 1980,
        completionTokens: 485,
        estimatedCostUsd: 0.001031,
        tavilyQueries: 2,
      },
      claims: [
        {
          id: "mmm-1",
          company: "3M Company",
          metric: "FY2018 Capital Expenditures (PP&E)",
          reportedValue: "$1,577M (+14.9% YoY)",
          period: "FY2018",
          sourceType: "chart",
          pageNumber: 1,
          region: { x: 5, y: 49, w: 90, h: 26 },
          quote:
            "Purchases of property, plant and equipment (CapEx): $1,577M in FY2018 vs $1,373M in FY2017.",
          verificationQuery:
            "3M FY2018 Form 10-K purchases of property plant and equipment 1577 million",
          status: "VERIFIED",
          confidence: 0.99,
          liveValue: "$1,577 million",
          explanation:
            "Matches 3M's FY2018 Form 10-K Consolidated Statements of Cash Flows and FinanceBench ground truth.",
          sources: [
            {
              title: "SEC EDGAR — 3M Company Form 10-K (FY2018)",
              url: "https://www.sec.gov/edgar/browse/?CIK=0000066740",
              snippet:
                "Purchases of property, plant and equipment totaled $1,577 million in 2018 compared to $1,373 million in 2017.",
            },
          ],
        },
        {
          id: "mmm-2",
          company: "3M Company",
          metric: "FY2018 Operating Cash Flow",
          reportedValue: "$6,439M",
          period: "FY2018",
          sourceType: "table",
          pageNumber: 1,
          region: { x: 5, y: 23, w: 90, h: 7 },
          quote: "Net cash provided by operating activities: $6,439M (FY2018).",
          verificationQuery:
            "3M FY2018 10-K net cash provided by operating activities 6439 million",
          status: "VERIFIED",
          confidence: 0.97,
          liveValue: "$6,439 million",
          explanation:
            "Confirmed against 3M's FY2018 Form 10-K operating cash flow line item ($6,439M).",
          sources: [
            {
              title: "SEC EDGAR — 3M Company Form 10-K (FY2018)",
              url: "https://www.sec.gov/edgar/browse/?CIK=0000066740",
              snippet:
                "Net cash provided by operating activities was $6,439 million for fiscal year 2018.",
            },
          ],
        },
      ],
    },
  },
  {
    id: "apple-fy2024-10k",
    title: "Apple Inc. — FY2024 Form 10-K Disaggregated Net Sales Exhibit",
    company: "Apple Inc.",
    ticker: "AAPL",
    filingPeriod: "FY2024 (Ended Sep 28, 2024)",
    imagePath: "/samples/apple-fy2025-segment-mix.png",
    description:
      "Public-domain Apple disaggregated revenue table & Services chart with an outdated internal memo claim to demonstrate live web flagging.",
    demoReport: {
      id: "demo-aapl-fy24",
      documentTitle: "Apple Inc. — FY2024 Form 10-K Net Sales Exhibit",
      company: "Apple Inc.",
      filingPeriod: "FY2024",
      mode: "demo",
      model: "nvidia/Nemotron-3.5-Super-VL",
      provider: "Nebius Token Factory",
      createdAt: "2026-12-28T00:00:00.000Z",
      executiveSummary:
        "Verified FY2024 Services ($96.2B) and Total Net Sales ($391.0B) against SEC filings. Flagged 1 internal memo discrepancy (<$90B Services claim) and marked FY2024 totals as superseded by newer fiscal-year filings.",
      metrics: {
        latencyMs: 2290,
        promptTokens: 2010,
        completionTokens: 540,
        estimatedCostUsd: 0.001089,
        tavilyQueries: 3,
      },
      claims: [
        {
          id: "aapl-1",
          company: "Apple Inc.",
          metric: "FY2024 Services Net Sales",
          reportedValue: "$96.2B (24.6% share)",
          period: "FY2024",
          sourceType: "chart",
          pageNumber: 1,
          region: { x: 5, y: 49, w: 90, h: 26 },
          quote: "Services net sales grew from $85.2B in FY2023 to $96.2B in FY2024.",
          verificationQuery:
            "Apple FY2024 Form 10-K Services net sales 96.2 billion",
          status: "VERIFIED",
          confidence: 0.98,
          liveValue: "$96.17 billion (FY2024 10-K)",
          explanation:
            "Matches Apple's audited FY2024 Form 10-K reporting $96,169M in Services net sales.",
          sources: [
            {
              title: "SEC EDGAR — Apple Inc. Form 10-K (FY2024)",
              url: "https://www.sec.gov/edgar/browse/?CIK=0000320193",
              snippet:
                "Services net sales were $96,169 million in fiscal 2024, compared to $85,200 million in fiscal 2023.",
            },
          ],
        },
        {
          id: "aapl-2",
          company: "Apple Inc.",
          metric: "Internal Memo Services Cap Claim",
          reportedValue: "Below $90B annually",
          period: "FY2024",
          sourceType: "footnote",
          pageNumber: 1,
          region: { x: 5, y: 78, w: 90, h: 12 },
          quote:
            "Internal memo claimed Services remained below $90B annually.",
          verificationQuery: "Apple annual Services revenue FY2024 FY2025",
          internalConsistencyNote:
            "Contradicts the disaggregated table and bar chart on the same page ($96.2B in FY2024).",
          status: "DISCREPANCY",
          confidence: 0.99,
          liveValue: "$96.2B in FY2024 (and higher in subsequent filings)",
          explanation:
            "The internal memo claim (<$90B) is factually wrong — Services surpassed $96.1B in FY2024 and continued growing in subsequent fiscal periods.",
          sources: [
            {
              title: "SEC EDGAR — Apple Inc. Filings",
              url: "https://www.sec.gov/edgar/browse/?CIK=0000320193",
              snippet:
                "Apple Services revenue exceeded $96 billion in FY2024.",
            },
          ],
        },
        {
          id: "aapl-3",
          company: "Apple Inc.",
          metric: "FY2024 Total Net Sales (Currency Check)",
          reportedValue: "$391.0B",
          period: "FY2024",
          sourceType: "table",
          pageNumber: 1,
          region: { x: 5, y: 34, w: 90, h: 7 },
          quote: "Total Net Sales: $391.0B in FY2024.",
          verificationQuery: "Apple Inc latest annual Form 10-K total net sales",
          status: "OUTDATED",
          confidence: 0.91,
          liveValue: "Superseded by newer FY2025/FY2026 annual 10-K filings",
          explanation:
            "The $391.0B figure is accurate for FY2024, but live filings show newer annual Form 10-K results are now available and supersede FY2024 totals for current analysis.",
          sources: [
            {
              title: "SEC EDGAR — Apple Inc. Latest Filings",
              url: "https://www.sec.gov/edgar/browse/?CIK=0000320193",
              snippet:
                "Subsequent fiscal year Form 10-K filings supersede FY2024 annual net sales figures.",
            },
          ],
        },
      ],
    },
  },
];

export function getSampleById(id: string): SampleFiling | undefined {
  return SAMPLE_FILINGS.find((s) => s.id === id);
}
