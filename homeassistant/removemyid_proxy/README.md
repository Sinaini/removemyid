# RemoveMyID AI Privacy Proxy

Keep your family's names, your address and who is home out of the prompts
Home Assistant sends to cloud AI. Personal data is swapped for placeholders
on the way out and restored in the answer, so Assist still uses the real names.

[![Add repository to my Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2FSinaini%2Fremovemyid)

Setup takes about five minutes: install the add-on, list the names to hide,
and point an AI integration such as Extended OpenAI Conversation at
`http://<home-assistant-ip>:8787/v1`. The built-in OpenAI integration can't
be used, because it has no base URL setting.

Full guide: [DOCS.md](DOCS.md), also shown in the add-on's Documentation tab.
