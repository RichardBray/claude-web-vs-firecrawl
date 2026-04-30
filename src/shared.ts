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

