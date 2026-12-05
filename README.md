# CodeMate AI

A browser code editor with an AI buddy built in. Paste or upload code, run tools from an Office-style ribbon
(syntax check, debug, security scan, optimize, repair, amplify, rating and more), see problems highlighted on the
exact lines, and accept fixes after a side-by-side review.

Users bring their own **Gemini**, **ChatGPT** or **Claude** API key. Keys, files and settings live in the visitor's
**browser**; the server only relays requests and stores nothing about users.

**Stack:** HTML, CSS, vanilla JS (ES modules), PHP 8.1+, JSON file storage. No database, no build step, no Composer.
The editor engine is [Monaco](https://github.com/microsoft/monaco-editor) (the engine behind VS Code), loaded from a CDN.

## Features

- Real code editor: tabs, 70+ languages, dark themes, minimap, find, folding, formatter, drag-and-drop upload
- Tools: Syntax Check, Debug, Security Scan, Rate Code, Optimize, Restructure, Repair, Amplify, Add Comments, Write Tests, Convert, Explain
- Problems highlighted in the gutter, as squiggles and as tinted lines; click a card to jump to the code
- One-click "Apply fix" per issue, or a diff review for full rewrites (accept / discard / tweak)
- Quality score (0-100) with correctness, security, performance, readability, maintainability
- CodeMate AI box (`Ctrl+K`): edit the selection or whole file from a prompt, or ask questions
- Explanations at Beginner / Intermediate / Expert level
- Run history, Markdown report export, connection test, import/export settings

## Project structure

```
codemate-ai/
├── index.php            Landing page
├── editor.php           The code editor workspace
├── settings.php         AI provider, key, model, editor preferences
├── docs.php             User guide
├── api/
│   ├── ai.php           POST: relays one request to Gemini / OpenAI / Claude
│   └── config.php       GET: public config (tools, providers, levels) for the UI
├── src/                 PHP classes (PSR-4 style, namespace CodeMate\)
│   ├── Config.php           reads data/config.json
│   ├── PromptBuilder.php    builds system + user prompts (server side)
│   ├── ResponseParser.php   turns model output into a clean, validated structure
│   ├── ProviderFactory.php
│   ├── Providers/           AbstractProvider, GeminiProvider, OpenAIProvider, ClaudeProvider
│   ├── Http.php, Response.php, ApiException.php
│   ├── RateLimiter.php, Stats.php, JsonStore.php
├── includes/            Shared PHP partials (bootstrap, head, nav, footer)
├── data/
│   ├── config.json      Site settings, limits, providers, models, tools and prompts
│   └── .htaccess        Blocks direct web access
└── assets/
    ├── css/             base, landing, docs, settings, editor
    ├── js/core/         storage (browser), api client, UI helpers, samples
    ├── js/editor/       app, monaco loader, files, markers, diff, report, runner, assistant, ribbon, connect
    ├── js/pages/        settings, site
    └── img/             logos, mascot, favicon
```

## Run it

**Locally** (PHP 8.1+ with cURL):

```bash
php -S localhost:8000
```

Open <http://localhost:8000>.

**On cPanel:**

1. Select PHP 8.1 or newer (cPanel -> Select PHP Version) and make sure the `curl` extension is on.
2. Upload the project contents into `public_html` (or a subfolder). Subfolders work: every URL is relative.
3. Make sure `data/` is writable by PHP (normally 755 folder; 644/664 files). It creates `stats.json` and `ratelimit.json` itself.
4. Enable SSL and uncomment the HTTPS redirect in `.htaccess`. Visitors send API keys, so HTTPS matters.
5. Open `/settings.php`, add a key, click **Test connection**.

## Configure

Everything lives in `data/config.json`:

| Section | What you can change |
|---|---|
| `limits` | Max code size, rate limit per minute, timeout, max output tokens |
| `providers` | Model lists and default model per provider. Users can also type any model ID |
| `levels` | Explanation levels and the wording sent to the AI |
| `tools` | Add or edit tools. Set `kind` (`report`, `code`, `answer`), `group` (ribbon tab), `icon` ([Bootstrap Icons](https://icons.getbootstrap.com)) and the `instruction` prompt |

To add a tool, add an entry under `tools`. It appears in the ribbon, landing page and guide automatically.

## How a request flows

```
Browser (key + code in localStorage)
   │  POST /api/ai.php  { provider, model, apiKey, tool, code, language, level, ... }
   ▼
PHP: validate -> rate limit -> PromptBuilder -> Provider (cURL) -> ResponseParser
   │  { ok, mode, data: { summary, scores, issues[], ... }, meta }
   ▼
Browser: highlights lines, renders report, shows diff, applies fixes
```

Tool kinds and their response data:

- `report` -> `summary`, `scores{overall, correctness, security, performance, readability, maintainability}`, `issues[]` (`severity`, `category`, `line`, `end_line`, `title`, `explanation`, `suggestion`, `fixed_snippet`), `positives[]`
- `code` -> `summary`, `changes[]`, `code`, `filename`
- `answer` -> `answer` (markdown)

## Security notes

- The API key is kept in the visitor's browser and sent only to `api/ai.php`, which uses it for that single request. It is never written to disk or logged, and is scrubbed from error messages.
- Provider endpoints are fixed in code (no user-supplied URLs), model IDs are validated, requests are same-origin only and rate limited per IP.
- Code sent to the AI is treated as untrusted data in the system prompt (basic prompt-injection defence).
- The editor renders AI text with escaping; Markdown answers go through an escaping renderer first.
- Optional hardening: add a Content-Security-Policy that allows `cdn.jsdelivr.net`, `fonts.googleapis.com` and `fonts.gstatic.com`.

## Troubleshooting

| Problem | Fix |
|---|---|
| "Could not reach the server" in the editor | PHP is not running, or `api/` is blocked. Open `/api/config.php` directly |
| Editor stays on "Starting the editor" | Monaco CDN is blocked. Check your network and ad blockers |
| "Model not found" | Pick another model in Settings, or type a valid ID under Custom model |
| Timeouts on long files | Select a smaller part of the code, or raise `request_timeout_seconds` and your host's `max_execution_time` |
| Stats or rate limit not saving | Make `data/` writable |

## Roadmap ideas

Multi-file project analysis, GitHub import, streaming responses, shareable report links, dark/light site toggle.

## License

MIT
