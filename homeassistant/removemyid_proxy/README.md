# Use cloud AI at home, without sharing your family's names

When Assist asks ChatGPT, Claude or Gemini a question, it can also send who
lives with you, who is home and where you live. This add-on swaps the names
and addresses you list for placeholders before the request leaves your
network, then puts the real ones back in the answer.

![Home Assistant sends "Is Noa home yet?" to the add-on, which sends "Is [TERM_1] home yet?" to the cloud AI and restores the name in the answer](https://raw.githubusercontent.com/Sinaini/removemyid/master/homeassistant/removemyid_proxy/images/how-it-works.png)

- **Runs on your Home Assistant.** There is no RemoveMyID server in between.
- **Stores nothing.** Requests are rewritten in memory and forgotten. Your API key is never logged.
- **Device commands still work.** Names inside entity IDs, such as `light.noa_lamp`, are hidden and restored too.
- **Shows its work.** The log counts what was hidden in each request, never the values.
- **Works with your provider.** OpenAI, Anthropic, Google, OpenRouter, Mistral, Groq or a custom URL.
- **Free and open source.**

## What changes in a request

![Before: Dana Levi is home, Noa is away, 14 Herzl St. After: the names and the address are replaced with TERM placeholders](https://raw.githubusercontent.com/Sinaini/removemyid/master/homeassistant/removemyid_proxy/images/what-the-ai-sees.png)

## Set up in about five minutes

1. **Install** the add-on.
2. **List what to hide.** In the Configuration tab, add your family's names and your address under *Always hide these terms*, then start the add-on.
3. **Connect your AI.** In an integration with a base URL setting, such as Extended OpenAI Conversation, use `http://<home-assistant-ip>:8787/v1`. You can only set it when you add the service, so an existing entry has to be added again.

The built-in OpenAI integration has no base URL setting, so it can't be used.
The **Documentation** tab has the full guide.

## Good to know

- Only text is protected. Camera images, audio and files pass through unchanged, unless you turn on *Block attachments*.
- Names in languages other than English are hidden only if you list them.

[Website](https://www.removemyid.com/home-assistant) · [Full guide](https://github.com/Sinaini/removemyid/blob/master/homeassistant/removemyid_proxy/DOCS.md) · [Report a problem](https://github.com/Sinaini/removemyid/issues)
