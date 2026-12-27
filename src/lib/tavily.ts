import { VerificationSource } from "./types";

const TAVILY_SEARCH_URL = "https://api.tavily.com/search";

interface TavilyApiResult {
  title?: string;
  url?: string;
  content?: string;
  published_date?: string;
}

export async function searchWithTavily(
  query: string,
  maxResults = 3
): Promise<VerificationSource[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) {
    return [];
  }

  const response = await fetch(TAVILY_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: "advanced",
      include_answer: false,
      max_results: maxResults,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(
      `Tavily Search error (${response.status}): ${errText.slice(0, 200)}`
    );
  }

  const data = (await response.json()) as { results?: TavilyApiResult[] };
  return (data.results || [])
    .filter((r) => Boolean(r.url && r.title))
    .map((r) => ({
      title: r.title || "Source",
      url: r.url || "",
      snippet: (r.content || "").trim(),
      publishedDate: r.published_date,
    }));
}
