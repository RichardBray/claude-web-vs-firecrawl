// Claude Agent SDK demo using built-in WebSearch + WebFetch.
//
// Same agent as branch 00, but here we walk every streamed message
// so you can see what the agent is doing under the hood.
//
// Run: bun run claude-web
// Run with full tool logs: VERBOSE=1 bun run claude-web

import { query } from "@anthropic-ai/claude-agent-sdk";
import { MODEL, USER_PROMPT, VERBOSE, header, truncate } from "./shared.ts";

header("Claude Agent SDK · built-in WebSearch + WebFetch");

const q = query({
  prompt: USER_PROMPT,
  options: {
    model: MODEL,
    allowedTools: ["WebSearch", "WebFetch"],
    permissionMode: "bypassPermissions",
    maxTurns: 10,
  },
});

// Each yielded message is one of:
//   system    — init info (tools available, model, etc.)
//   assistant — model output: text and/or tool_use blocks
//   user      — tool_result blocks (what a tool returned)
//   result    — final summary with cost, duration, output
for await (const msg of q) {
  switch (msg.type) {
    case "system":
      if (msg.subtype === "init" && VERBOSE) {
        console.log(`[init] tools available: ${msg.tools.join(", ")}`);
      }
      break;

    case "assistant":
      for (const block of msg.message.content) {
        if (block.type === "text" && block.text.trim()) {
          console.log(`\n[assistant]\n${block.text}`);
        } else if (block.type === "tool_use" && VERBOSE) {
          console.log(`\n[tool_use] ${block.name} ${JSON.stringify(block.input)}`);
        }
      }
      break;

    case "user":
      if (!VERBOSE) break;
      const content = msg.message.content;
      if (typeof content === "string") break;
      for (const block of content) {
        if (block.type === "tool_result") {
          const text =
            typeof block.content === "string"
              ? block.content
              : JSON.stringify(block.content, null, 2);
          console.log(`\n[tool_result]\n${truncate(text)}`);
        }
      }
      break;

    case "result":
      header("Run summary");
      console.log(`status:   ${msg.subtype}`);
      console.log(`duration: ${msg.duration_ms} ms`);
      console.log(`turns:    ${msg.num_turns}`);
      if ("total_cost_usd" in msg) {
        console.log(`cost:     $${msg.total_cost_usd.toFixed(4)}`);
      }
      break;
  }
}
