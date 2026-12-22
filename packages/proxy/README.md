# @removemyid/proxy

A self-hosted, drop-in base URL for LLM APIs. It pseudonymises personal data
before a request leaves your network and restores it in the response,
including in streamed responses and tool-call arguments.

```
your app ──"Email dana@acme.com"──▶ proxy ──"Email [EMAIL_1]"──▶ provider
your app ◀──"Sent to dana@acme.com"── proxy ◀──"Sent to [EMAIL_1]"── provider
```

- **No state, no storage.** Every chat request carries the full history, so
  the proxy pseudonymises it in order with a fresh vault each time. The same
  value gets the same token on every turn, and nothing is kept between
  requests.
- **Keys pass through.** `Authorization` / `x-api-key` go to the provider
  untouched and are never logged.
- **Streaming aware.** Tokens split across SSE chunks (`[PER` + `SON_1]`) are
  reassembled before they're restored.
- **Supports** OpenAI Chat Completions and Responses, Anthropic Messages, and
  any JSON API whose text sits under `content`/`text`/`prompt`/`input` (Gemini,
  Mistral, Groq, OpenRouter, local OpenAI-compatible servers).

## Run

```bash
docker build -f packages/proxy/Dockerfile -t removemyid-proxy .
docker run -p 8787:8787 -e ALWAYS_REDACT="Acme Corp,Project Falcon" removemyid-proxy
```

Then point your client at it:

```bash
export OPENAI_BASE_URL=http://localhost:8787/v1
export ANTHROPIC_BASE_URL=http://localhost:8787/anthropic
```

One proxy can serve several providers by path prefix: `/openai`, `/anthropic`,
`/google`, `/openrouter`, `/mistral`, `/groq`. Unprefixed paths go to
`UPSTREAM_URL`.

## Configuration

| Variable          | Default                  | Meaning                                                   |
|-------------------|--------------------------|-----------------------------------------------------------|
| `PORT`            | `8787`                   |                                                           |
| `UPSTREAM`        | `openai`                 | Preset for unprefixed paths                               |
| `UPSTREAM_URL`    |                          | Overrides `UPSTREAM` with any base URL                    |
| `ALWAYS_REDACT`   |                          | Comma-separated terms always replaced (`[TERM_n]`)        |
| `NEVER_REDACT`    |                          | Comma-separated terms never replaced                      |
| `ONLY_CATEGORIES` |                          | Detect only these categories                              |
| `SKIP_CATEGORIES` |                          | Detect everything but these                               |
| `LOG_STATS`       | `true`                   | Log per-request counts by category (never values)         |
| `BLOCK_ATTACHMENTS` | `false`                | Refuse requests with images, audio or files (not rewritten) |

`GET /healthz` reports liveness; `GET /removemyid/stats` gives running totals.

## Limitations

Detection is regex and lightweight NLP, not a trained model: a strong first
pass, not a compliance guarantee. Use `ALWAYS_REDACT` for names that must
never leave. The proxy has no authentication of its own, so run it on a
private network.
