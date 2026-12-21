# RemoveMyID AI Privacy Proxy

When Home Assistant talks to a cloud model (OpenAI, Anthropic, Gemini, …) it
sends a lot about your home: your family's names, room names, device names,
your address, who is home. This add-on sits between Home Assistant and the AI
provider. It replaces personal data with placeholders before the request
leaves your network, and puts the real values back into the answer, so
Assist still says "Turning on Dana's lamp".

```
Home Assistant ──"Is Dana home?"──▶ proxy ──"Is [PERSON_1] home?"──▶ OpenAI
Home Assistant ◀──"Dana is home"── proxy ◀──"[PERSON_1] is home"── OpenAI
```

Nothing is stored. Each request is rewritten in memory and forgotten. Your
API key passes straight through and is never logged.

## Setup

1. Install the add-on and pick your **AI provider**.
2. Fill in **Always hide these terms**. This is the most important step for a
   smart home. Detection catches emails, phone numbers, addresses and common
   names, but it can't know that `Noa` is your daughter or that
   `Herzl 12` is your street. Add:
   - everyone's first and last names
   - your street address and town
   - anything else that identifies you (Wi-Fi name, alarm codes, car plates)
3. Start the add-on.
4. In your AI integration, set the **base URL** to the proxy:

   | Provider  | Base URL                                       |
   |-----------|------------------------------------------------|
   | OpenAI    | `http://<home-assistant-ip>:8787/v1`           |
   | Anthropic | `http://<home-assistant-ip>:8787/anthropic`    |
   | Google    | `http://<home-assistant-ip>:8787/google`       |

   Not every integration exposes a base URL setting. It works with
   integrations that do, such as *Extended OpenAI Conversation* (HACS) and
   other OpenAI-compatible integrations. If yours has no such field, the
   proxy can't be put in front of it.

## Checking it works

The add-on log shows one line per request with how many items were hidden and
of which kind, for example:

```
POST /v1/chat/completions -> pseudonymised 6 (person=3, place=1, manual=2)
```

Values are never logged. Running totals are at
`http://<home-assistant-ip>:8787/removemyid/stats`.

## Limitations

- Detection is pattern- and dictionary-based. Use **Always hide these terms**
  for anything that must never leave the house.
- Name detection is English-only. Names in other languages are caught only
  if you list them.
- Images and audio pass through unchanged.
- The proxy listens without authentication on your local network. Don't
  forward port 8787 to the internet.
