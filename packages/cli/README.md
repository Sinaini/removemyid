# @removemyid/cli

Remove personal data from text and files, locally. Also an **MCP server** that
lets AI agents (Claude Code, Claude Desktop, Cursor, …) work on files full of
customer data without that data ever entering the model's context.

## Command line

```bash
npx @removemyid/cli customers.csv -o customers.redacted.csv
pbpaste | npx @removemyid/cli | pbcopy          # clean the clipboard before pasting into a chatbot
git diff | npx @removemyid/cli check            # exit 1 if the diff contains personal data
```

Modes: `--mode pseudonym` (default, `[PERSON_1]`), `label` (`[NAME]`), `redacted`.
Lists: `--always "Acme,Project Falcon"`, `--never "support@acme.com"`,
`--only email,phone`, `--skip date`.

## MCP server

```bash
claude mcp add removemyid -- npx -y @removemyid/cli mcp --root .
```

| Tool                    | What it does                                                                                     |
|-------------------------|--------------------------------------------------------------------------------------------------|
| `read_file_redacted`    | Reads a file with personal data swapped for stable placeholders (`[PERSON_1]`, `[EMAIL_2]`)       |
| `write_file_restored`   | Writes a file, swapping placeholders back to the real values on disk                             |
| `redact_text`           | One-off redaction of a string                                                                    |
| `detect_pii`            | Categories and positions of personal data in a string (values are not echoed back)               |
| `privacy_session_stats` | How many placeholders this session has issued                                                     |

The agent reads `customers.csv` and sees `[PERSON_1],[EMAIL_1]`. It writes a
report about `[PERSON_1]`, and the file on disk says "Dana Levi". The mapping
lives only in the server process and no tool returns it. File access is
confined to the `--root` directories (default: the working directory).

## Limitations

Detection is regex and lightweight NLP (English names), not a trained model.
Use `--always` for names that must never reach the model.
