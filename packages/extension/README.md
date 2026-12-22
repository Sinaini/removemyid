# RemoveMyID: Private AI (browser extension)

[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/removemyid-private-ai/ghapehbnadeoeopicgkfnnghmnpcfokg)

Use ChatGPT, Claude, Gemini, Mistral, Perplexity, Copilot and DeepSeek
without handing them personal data.

- **Paste:** names, emails, phone numbers, IDs, card numbers, addresses and
  your own "always hide" terms are swapped for placeholders (`[PERSON_1]`)
  before the chat box ever sees them.
- **Send:** typed messages are checked when you press Enter or click send.
  You choose **Hide and send**, **Send as is** or **Edit**.
- **Answers:** placeholders in the page are shown as the real values again,
  lightly highlighted. The AI never saw them; you do.

The mapping between placeholders and real values lives in
`chrome.storage.session`: in memory, per site, never synced, gone when the
browser closes. Nothing is sent anywhere: the extension makes no network
requests.

## Build and load

```bash
npm run build -w @removemyid/extension      # → packages/extension/dist
```

Open `chrome://extensions`, enable Developer mode, then **Load unpacked** and
choose `packages/extension/dist`. `npm run package -w @removemyid/extension`
writes a zip for the Chrome Web Store.

## Testing without installing

`node build.mjs --harness`, then serve `dist/` and open `harness.html`: a fake
chat page with a `chrome.*` stub that records what the "AI" received in
`window.__sent`.

## Known limitations

- Rich editors are fed through a synthetic paste event so their state stays
  consistent. This is verified on a plain `contenteditable` harness. Each
  site's editor (ProseMirror on ChatGPT and Claude, Quill on Gemini) should be
  checked by hand after site updates.
- The sites' own "copy response" buttons copy from the app's state, which
  still holds placeholders. Selecting text and pressing Ctrl+C copies the
  real values.
- Text files you attach, drop or paste (.txt, .csv, .json, .md, code, logs, up to 2 MB, UTF-8) are cleaned before the site sees them. PDFs, Office files and images are not: the extension holds them and asks first (cancel, upload anyway, or redact on removemyid.com). Sites that open files through the File System Access API instead of a file input are not covered.
- Name detection is English-only. Add other names under **Always hide**.
