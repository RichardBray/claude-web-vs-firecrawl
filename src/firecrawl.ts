// Claude Agent SDK demo using Firecrawl as the web layer.
//
// Same prompt and same model as claude-web.ts — the only thing that
// changes is HOW the agent reaches the web. Built-in WebSearch /
// WebFetch are hidden; Firecrawl is exposed as two custom tools.
//
// Run: bun run firecrawl

import {
  query,
  createSdkMcpServer,
  tool,
} from "@anthropic-ai/claude-agent-sdk";
import { Firecrawl } from "@mendable/firecrawl-js";
import { z } from "zod";
import { MODEL, USER_PROMPT } from "./shared.ts";

if (!process.env.FIRECRAWL_API_KEY) {
  console.error("FIRECRAWL_API_KEY is not set");
  process.exit(1);
}

const firecrawl = new Firecrawl({ apiKey: process.env.FIRECRAWL_API_KEY });

// Wrap Firecrawl's scrape + search as MCP tools the agent can call.
// Each tool() takes: name, description (the model reads this to decide
// when to use it), a Zod schema for inputs, and an async handler.
const firecrawlServer = createSdkMcpServer({
  name: "firecrawl",
  version: "0.1.0",
  tools: [
    tool(
      "firecrawl_scrape",
      "Scrape a single URL and return clean markdown. Handles JavaScript-rendered pages.",
      { url: z.url().describe("The URL to scrape") },
      async ({ url }) => {
        const doc = await firecrawl.scrape(url, { formats: ["markdown"] });
        return {
          content: [{ type: "text", text: doc.markdown ?? "(no markdown)" }],
        };
      },
    ),
    tool(
      "firecrawl_search",
      "Search the web and return a list of relevant URLs and snippets.",
      { query: z.string().describe("The search query") },
      async ({ query: q }) => {
        const res = await firecrawl.search(q, { limit: 5 });
        return {
          content: [{ type: "text", text: JSON.stringify(res, null, 2) }],
        };
      },
    ),
  ],
});

const q = query({
  prompt: USER_PROMPT,
  options: {
    model: MODEL,
    settingSources: [],
    // Register our MCP server. Tool names the model sees are namespaced:
    // mcp__firecrawl__firecrawl_scrape, mcp__firecrawl__firecrawl_search.
    mcpServers: { firecrawl: firecrawlServer },
    // Block Claude's built-in web tools so the only path to the web
    // is through Firecrawl.
    disallowedTools: ["WebSearch", "WebFetch"],
    allowedTools: [
      "mcp__firecrawl__firecrawl_scrape",
      "mcp__firecrawl__firecrawl_search",
    ],
    permissionMode: "bypassPermissions",
    maxTurns: 10,
  },
});

for await (const msg of q) {
  switch (msg.type) {
    case "system":
      if (msg.subtype === "init") {
        const fc = msg.tools.filter((t) => t.includes("firecrawl"));
        console.log(`[init] model: ${msg.model}`);
        console.log(`[init] firecrawl tools: ${fc.join(", ")}`);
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
