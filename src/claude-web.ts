// Simplest possible Claude Agent SDK web demo.
//
// The agent has access to Claude's built-in WebSearch + WebFetch tools,
// figures out how to answer the prompt on its own, and prints the answer.
//
// Run: bun run claude-web

import { query } from "@anthropic-ai/claude-agent-sdk";

const TARGET_URL = "https://vercel.com/pricing";

const PROMPT = `
Go to ${TARGET_URL} and extract the pricing tiers.
Return a markdown table with: plan name, monthly price (USD),
and 3 key included features. Only output the table.
`.trim();

const q = query({
  prompt: PROMPT,
  options: {
    model: "claude-sonnet-4-6",
    allowedTools: ["WebSearch", "WebFetch"],
    permissionMode: "bypassPermissions",
  },
});

for await (const msg of q) {
  // We only care about the final answer here.
  // (Branch 01 shows how to inspect every tool call along the way.)
  if (msg.type === "result" && msg.subtype === "success") {
    console.log(msg.result);
  }
}
