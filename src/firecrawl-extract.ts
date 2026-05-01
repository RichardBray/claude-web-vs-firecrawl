// Branch 3: structured extraction with Firecrawl.
//
// In branch 2, firecrawl_scrape returned the whole page as markdown
// and the agent had to read through it to build the table. Here we
// give the agent a single tool — firecrawl_extract — that takes a
// URL + a Zod schema and returns typed JSON shaped exactly to the
// schema. Firecrawl runs an LLM internally against the rendered page
// to fill the schema, so the agent gets back data, not prose.
//
// Run: bun run firecrawl-extract

import {
  query,
  createSdkMcpServer,
  tool,
} from "@anthropic-ai/claude-agent-sdk";
import { Firecrawl } from "@mendable/firecrawl-js";
import { z } from "zod";
import { MODEL, TARGET_URL } from "./shared.ts";

if (!process.env.FIRECRAWL_API_KEY) {
  console.error("FIRECRAWL_API_KEY is not set");
  process.exit(1);
}

const firecrawl = new Firecrawl({ apiKey: process.env.FIRECRAWL_API_KEY });

// The shape we want back. Firecrawl + the underlying LLM will fill
// these fields by reading the rendered page.
const PricingSchema = z.object({
  plans: z.array(
    z.object({
      name: z.string().describe("Plan name, e.g. Hobby, Pro, Enterprise"),
      monthlyPriceUsd: z
        .string()
        .describe("Monthly price in USD, or 'Free' / 'Custom'"),
      keyFeatures: z
        .array(z.string())
        .describe("3-5 of the most important included features"),
    }),
  ),
});

const firecrawlServer = createSdkMcpServer({
  name: "firecrawl",
  version: "0.1.0",
  tools: [
    tool(
      "firecrawl_extract",
      "Extract structured JSON from a URL. Returns data shaped to a fixed pricing schema: { plans: [{ name, monthlyPriceUsd, keyFeatures[] }] }.",
      { url: z.url().describe("The URL to extract pricing data from") },
      async ({ url }) => {
        // The magic: pass a Zod schema as the json format and Firecrawl
        // returns typed data on `doc.json` instead of (or in addition to)
        // markdown.
        const doc = await firecrawl.scrape(url, {
          formats: [{ type: "json", schema: PricingSchema }],
        });
        const text = doc.json
          ? JSON.stringify(doc.json, null, 2)
          : `Firecrawl returned no structured data for ${url}. The page may not match the schema.`;
        return { content: [{ type: "text", text }] };
      },
    ),
  ],
});

// Different prompt this round: ask for typed JSON, not a markdown table.
// The agent should pick firecrawl_extract in one shot.
const PROMPT = `
Extract the pricing tiers from ${TARGET_URL} as structured JSON.
Return ONLY the JSON object — no commentary, no markdown fences.
`.trim();

const q = query({
  prompt: PROMPT,
  options: {
    model: MODEL,
    settingSources: [],
    mcpServers: { firecrawl: firecrawlServer },
    disallowedTools: ["WebSearch", "WebFetch"],
    allowedTools: ["mcp__firecrawl__firecrawl_extract"],
    permissionMode: "bypassPermissions",
    maxTurns: 6,
  },
});

for await (const msg of q) {
  switch (msg.type) {
    case "system":
      if (msg.subtype === "init") {
        console.log(`[init] model: ${msg.model}`);
      }
      break;

    case "assistant":
      for (const block of msg.message.content) {
        if (block.type === "text" && block.text.trim()) {
          console.log(`\n[assistant]\n${block.text}`);
        } else if (block.type === "tool_use") {
          console.log(`\n[tool_use] ${block.name} ${JSON.stringify(block.input)}`);
        }
      }
      break;

    case "user":
      const content = msg.message.content;
      if (typeof content === "string") break;
      for (const block of content) {
        if (block.type === "tool_result") {
          const text =
            typeof block.content === "string"
              ? block.content
              : JSON.stringify(block.content, null, 2);
          console.log(`\n[tool_result]\n${text}`);
        }
      }
      break;

    case "result":
      console.log("\nRESULTS:");
      console.log(`status:   ${msg.subtype}`);
      console.log(`duration: ${msg.duration_ms} ms`);
      console.log(`turns:    ${msg.num_turns}`);
      if ("total_cost_usd" in msg) {
        console.log(`cost:     $${msg.total_cost_usd.toFixed(4)}`);
      }
      break;
  }
}
