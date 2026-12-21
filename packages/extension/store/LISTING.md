# Chrome Web Store listing

Everything to paste into the [Chrome Web Store developer dashboard](https://chrome.google.com/webstore/devconsole),
field by field. Images are in `store/assets/` (regenerate with `node store/render.mjs`).
Upload `removemyid-extension-<version>.zip` from `npm run package`.

---

## Package

- **Zip:** `packages/extension/removemyid-extension-0.1.0.zip`
- **Name** (from the manifest): RemoveMyID: Private AI
- **Summary** (from the manifest, 131/132 characters):
  Use ChatGPT, Claude and Gemini without leaking personal data. Names, emails and IDs are hidden before sending, restored in replies.

## Store listing tab

**Category:** Privacy & Security (if not offered: Productivity → Tools)

**Language:** English

**Description:**

```
Use ChatGPT, Claude, Gemini and other AI chats without handing them your clients', patients' or colleagues' personal details.

RemoveMyID swaps names, email addresses, phone numbers, addresses, card and bank account numbers, ID and passport numbers, and API keys for placeholders such as [PERSON_1] and [EMAIL_1] before anything is sent. The AI works with the placeholders. When its answer comes back, the real values are filled back in on your screen, highlighted, so the reply reads naturally and you can copy it straight into an email.

HOW IT WORKS
• Paste: personal details in pasted text become placeholders before the chat box sees them.
• Type: if a message you typed contains personal details, you're asked before it's sent: hide them, send as is, or edit.
• Files: text files you attach, drop or paste (CSV, TXT, JSON, Markdown, code, logs) are cleaned before upload. PDFs, images and Office files are held until you choose to cancel, upload anyway, or redact them first on removemyid.com.
• Answers: placeholders in the AI's reply are shown as the real values, only in your browser.

PRIVATE BY DESIGN
• Everything happens inside the extension. It makes no network requests of its own: no servers, no account, no analytics.
• The placeholder map lives in memory and is forgotten when you close the browser.
• Real values are never written back into a text box, so editing a reply can't leak them.
• Open source: every claim can be checked on GitHub.

YOUR RULES
• "Always hide" list for client names, project codenames or your own address.
• "Never hide" list for your company or product names.
• Optionally hide dates too.

WORKS ON
ChatGPT, Claude, Gemini, Microsoft Copilot, Mistral Le Chat, Perplexity and DeepSeek.

GOOD TO KNOW
• Detection is automatic and very good, but no detector is perfect. Glance at the card that shows what was hidden.
• Name detection works best in English. Add other names to "Always hide".
• RemoveMyID is not affiliated with OpenAI, Anthropic, Google, Microsoft, Mistral, Perplexity or DeepSeek.

Need it for a team? Shared lists, central policy and an audit log are coming: removemyid.com/teams
```

**Screenshots** (1280×800, in this order):
1. `screenshot-1-paste.png`
2. `screenshot-2-restore.png`
3. `screenshot-3-send-check.png`
4. `screenshot-4-files.png`
5. `screenshot-5-private.png`

**Small promo tile** (440×280): `promo-small-440x280.png`
**Marquee promo tile** (1400×560, optional): `promo-marquee-1400x560.png`

**Official URL:** none (needs a verified Search Console property; optional)
**Homepage URL:** https://www.removemyid.com/ai
**Support URL:** https://github.com/Sinaini/removemyid/issues

## Privacy practices tab

**Single purpose:**

```
Keeps personal details out of AI chat services: it replaces names, contact details and ID numbers in what the user sends to AI chat sites with placeholders, and shows the real values back to the user in the replies.
```

**Permission justification: storage**

```
Stores the user's settings (on/off switches and their "always hide" / "never hide" lists), a count of hidden items per category for the popup, and, in session storage only, the map from each placeholder to its real value so replies can be shown with the real values. Nothing is sent anywhere.
```

**Permission justification: host permissions** (the content script's sites)

```
The content script runs only on the AI chat sites listed in the manifest. It needs to read and change the chat box to replace personal details before a message or file is sent, and to read the chat page to show real values in place of placeholders in the replies. It does not run on any other site.
```

**Remote code:** No, I am not using remote code.

**Data usage.** The extension handles this data only on the user's device and never transmits it,
but tick it so the disclosure matches what the extension touches:

- [x] Personally identifiable information
- [x] Personal communications
- [x] Website content
- everything else unticked

Certify all three:
- [x] I do not sell or transfer user data to third parties, outside of the approved use cases
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** https://www.removemyid.com/privacy

## Distribution tab

- **Payments:** Free
- **Visibility:** Public (or Unlisted for a soft launch: only people with the link can install)
- **Regions:** All regions

## Test instructions (for the reviewer)

```
No account or setup needed for the extension itself.
1. Open https://chatgpt.com (or claude.ai / gemini.google.com; their own sign-in is required to chat).
2. Paste: "Write a short note to Dana Levi, dana.levi@example.com, +1 415 555 2671." The chat box receives [PERSON_1], [EMAIL_1], [PHONE_1] and a card lists what was hidden.
3. Send it. In the reply, the placeholders are shown as the real values, highlighted green.
4. Type a message containing an email address and press Enter: a card asks before sending.
5. Attach a .csv file containing names or emails: the site receives a cleaned copy.
The popup (toolbar icon) has the settings. All processing is local; the extension makes no network requests.
```
