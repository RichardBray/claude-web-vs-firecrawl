// Shared config used by every demo script.
// Same prompt + URL on both sides keeps the comparison fair.

export const TARGET_URL = "https://vercel.com/pricing";

export const USER_PROMPT = `
Go to ${TARGET_URL} and extract the pricing tiers.
Return a markdown table with: plan name, monthly price (USD),
and 3 key included features. Only output the table.
`.trim();

// Pin the model in one place so swaps are easy.
export const MODEL = "claude-sonnet-4-6";

// Set VERBOSE=1 in the shell to see every tool call + tool result.
export const VERBOSE = process.env.VERBOSE === "1";

export function truncate(s: string, n = 400): string {
  return s.length <= n ? s : s.slice(0, n) + `\n… [+${s.length - n} more chars]`;
}

export function header(title: string): void {
  const bar = "─".repeat(60);
  console.log(`\n${bar}\n  ${title}\n${bar}`);
}
