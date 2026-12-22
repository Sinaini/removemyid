# RemoveMyID AI Privacy Proxy

When Home Assistant talks to a cloud model, it sends a lot about your home:
your family's names, room and device names, your address, who is home. This
add-on sits between Home Assistant and the AI provider. It replaces personal
data with placeholders before the request leaves your network, and puts the
real values back into the answer, so Assist still says "Turning on Noa's lamp".

```
Home Assistant ──"Is Noa home yet?"──▶ proxy ──"Is [TERM_1] home yet?"──▶ OpenAI
Home Assistant ◀──"Noa is home"──────── proxy ◀──"[TERM_1] is home"─────── OpenAI
```

Nothing is stored. Each request is rewritten in memory and forgotten. Your
API key passes straight through and is never logged.

## 1. Install the add-on

[![Add repository to my Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FSinaini%2Fremovemyid)

Or by hand: **Settings → Add-ons → Add-on Store → ⋮ → Repositories**, add
`https://github.com/Sinaini/removemyid`, then refresh. **RemoveMyID AI Privacy
Proxy** appears at the bottom of the store. Click **Install**.

Add-ons need Home Assistant OS or a Supervised install.

## 2. Configure it

On the **Configuration** tab:

- **AI provider:** where requests go, for example `openai`.
- **Always hide these terms:** the most important setting for a smart home.
  Detection catches emails, phone numbers and common names, but it can't
  know that `Noa` is your daughter or that `Herzl 12` is your street. Add:
  - everyone's first and last names, including nicknames
  - your street address and town
  - anything else that identifies you: Wi-Fi name, car plates, alarm codes

- **Block attachments:** refuses requests that contain images, audio or files,
  because these can't be protected. Leave it off if you use AI with camera
  snapshots.

**Save**, then **Start** the add-on (or **Restart** after changes).

## 3. Point an AI integration at the proxy

The proxy only helps if Home Assistant sends its AI requests *through* it, so
you need an integration that lets you change the server address (base URL).

> **The built-in OpenAI integration can't be used.** It only talks to
> OpenAI's own servers and has no base URL setting.

Use **Extended OpenAI Conversation** instead:

1. **Settings → Marketplace** (Home Assistant 2026.11 and newer; on older
   versions use HACS). Search for **Extended OpenAI Conversation**, or use
   **Add from link** with `jekalmin/extended_openai_conversation`. Install it
   and restart Home Assistant when asked.
2. **Settings → Devices & services → Add integration → Extended OpenAI
   Conversation.** Enter your OpenAI API key and set **Base URL** to:

   | Provider  | Base URL                              |
   |-----------|---------------------------------------|
   | OpenAI    | `http://<home-assistant-ip>:8787/v1`  |

   Use the IP address you open Home Assistant at, for example
   `http://192.168.1.50:8787/v1`.

   > **Already using Extended OpenAI Conversation?** Base URL can only be set
   > when you add the service. An existing entry has no option to change it, and
   > it isn't in the conversation agent's settings. Open the integration, click
   > **Add service**, and create a new entry with the Base URL above. Once it
   > works, delete the old entry, which still goes straight to OpenAI. Copy any
   > custom prompt or functions from it first.
3. **Settings → Voice assistants**, open your assistant and choose it as the
   **Conversation agent**. If you have two entries, make sure it's the new one.

Any other integration with a base URL setting works the same way. To reach a
different provider without changing the add-on's setting, put its name first
in the path: `http://<ip>:8787/anthropic`, `/google`, `/openrouter/v1`,
`/mistral/v1` or `/groq/v1`. Anything else goes to the add-on's **AI provider**.

## 4. Check it works

Ask Assist something that includes a name from your list, such as
"Is Noa home?". Then:

- When the add-on starts, the **Log** tab shows `always redact: 7 term(s)`, with
  the number of terms on your list. If it says 0, your list isn't being used.
- The add-on's **Log** tab shows one line per request with what was hidden,
  by kind only. Values are never logged:
  ```
  POST /v1/chat/completions -> pseudonymised 3 (person=1, manual=2)
  ```
  `manual` means a term from your **Always hide** list.
- Assist answers with the real names, not `[PERSON_1]`.
- Running totals: `http://<home-assistant-ip>:8787/removemyid/stats`.

### Test without Home Assistant

From any computer on your network (PowerShell shown; no API key needed):

```powershell
$body = '{"model":"gpt-4o-mini","messages":[{"role":"user","content":"Email dana.levi@example.com about Noa"}]}'
try { Invoke-RestMethod "http://<home-assistant-ip>:8787/v1/chat/completions" -Method Post -ContentType "application/json" -Body $body } catch { $_.Exception.Message }
Invoke-RestMethod "http://<home-assistant-ip>:8787/removemyid/stats"
```

Without a key OpenAI answers **401**, which is expected; the stats still show
the email and name were hidden before the request left. Add
`-Headers @{Authorization = "Bearer <your key>"}` to get a real answer back
with the real values in it.

## Troubleshooting

- **Assist answers with `[PERSON_1]`:** the integration isn't going through
  the proxy for its answers, or it's using a different base URL. Check the
  Base URL ends in `:8787/v1`.
- **`pseudonymised 0` for a name you listed:** check the spelling in **Always
  hide**, save, and restart the add-on.
- **"You didn't provide an API key":** the request reached OpenAI without a
  key. Set the key in the integration, not in the add-on.
- **I can't find the Base URL setting:** it only appears in the **Add service**
  form, not on an existing entry. See step 3.
- **Nothing in the log:** the integration isn't using the proxy. Recheck the
  Base URL and the IP address.

## Limitations

- Detection is pattern- and dictionary-based. Use **Always hide these terms**
  for anything that must never leave the house.
- Name detection is English-only. Names in other languages are caught only if
  you list them.
- Only text is protected. Images (such as camera snapshots), audio, PDFs and
  other files, and file names, pass through unchanged. The log says
  `1 attachment sent unprotected` when this happens.
- Entity IDs use Latin letters. If a device has a Hebrew name, its ID may spell
  that name in Latin letters. Check the ID under **Settings → Devices &
  services → Entities**, and add that spelling to the list too.
- Names inside entity IDs are hidden only if they are on your list.
- The proxy listens without authentication on your local network. Don't
  forward port 8787 to the internet.
