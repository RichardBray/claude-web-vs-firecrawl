# Claude Web Tools vs Firecrawl

Side-by-side demo of the Claude Agent SDK using its built-in web tools vs. Firecrawl as the web layer.

Built across branches so each step is easy to follow:

| Branch | What's in it |
|---|---|
| `demo/00-minimal` | Simplest Agent SDK call — built-in `WebSearch` / `WebFetch`, prints the answer |
| `demo/01-native-web` | Same, but logs every tool call + tool result so you can watch the agent work |
| `demo/02-firecrawl` | Adds a Firecrawl version + side-by-side runner |
| `demo/03-structured-extract` | Adds `firecrawl_extract` — typed JSON via a Zod schema |

## Setup

Requires [Bun](https://bun.sh) and `ANTHROPIC_API_KEY` in your shell (later branches also need `FIRECRAWL_API_KEY`).

```sh
bun install
bun run claude-web         # built-in WebSearch + WebFetch
bun run firecrawl          # Firecrawl as the web layer (markdown)
bun run firecrawl-extract  # Firecrawl with a Zod schema → typed JSON
```
