# Changelog

## 0.1.1

- Names on your list are now hidden inside entity IDs too, such as `light.noa_lamp`, and device commands still reach the right device.
- Listed Hebrew names are hidden when a prefix is attached, such as `לנועה` or `בהרצל 12`.
- Ordinary words next to a listed name are no longer hidden, so the AI understands questions like "Is Noa home?".
- Names are now hidden in tool calls and results for Anthropic, Gemini and the OpenAI Responses API.
- The log shows when a request contains an image or file, which is sent as is.
- New **Block attachments** setting refuses those requests. It is off by default.
- New icon, logo and illustrations.

## 0.1.0

First release.

- Hides listed terms, emails, phone numbers and common English names in requests to cloud AI, and restores them in the answer.
- Supports OpenAI, Anthropic, Google, OpenRouter, Mistral, Groq and custom providers.
- Logs how many items were hidden per request, never the values.
