// Claude Agent SDK demo using built-in WebSearch + WebFetch.
//
// Walks every streamed message so you can see what the agent is doing:
// init info, tool calls, tool results, and the final answer.
//
// Run: bun run claude-web

import { query } from "@anthropic-ai/claude-agent-sdk";
import { MODEL, USER_PROMPT, header, truncate } from "./shared.ts";

header("Claude Agent SDK · built-in WebSearch + WebFetch");

const q = query({
  prompt: USER_PROMPT,
  options: {
    model: MODEL,
    // Don't inherit the user's Claude Code config (project CLAUDE.md,
    // user settings, etc.) so the demo runs the same on every machine.
    settingSources: [],
    // Hide every tool except the two web tools, so the agent has only
    // one path to the answer. `disallowedTools` removes them entirely
    // from the model's context.
    allowedTools: ["WebSearch", "WebFetch"],
    disallowedTools: [
      "Bash", "Read", "Write", "Edit", "Glob", "Grep",
      "Task", "TodoWrite", "Skill", "ToolSearch", "NotebookEdit",
      "AskUserQuestion", "EnterPlanMode", "ExitPlanMode",
    ],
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
      if (msg.subtype === "init") {
        // Only print the web tools the agent will actually use.
        const web = msg.tools.filter((t) => t === "WebSearch" || t === "WebFetch");
        console.log(`[init] model: ${msg.model}`);
        console.log(`[init] web tools: ${web.join(", ")}`);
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
