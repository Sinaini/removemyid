# Changelog

## 0.1.2

**Important: please update.** In 0.1.0 and 0.1.1 the add-on could not read its settings, so the *Always hide these terms* list and all other options were ignored without an error. Names on your list may have been sent to your AI provider.

- Settings are now read correctly. After updating, the log should show `always redact:` with the number of terms on your list.
- The add-on refuses to start, with a clear message, if it can't read its settings.
- The log warns you if the list is empty.
- The current time and sensor readings are no longer mistaken for phone numbers and dates.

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
