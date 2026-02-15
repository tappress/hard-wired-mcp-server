# Hard Wired MCP Server

Token-aware MCP server for Hard Wired tools.

## Run

```bash
cd ~/hard-wired-mcp-server
npm install
node src/server.mjs
```

## Environment
- `HARD_WIRED_CATALOG_URL` (default: `http://127.0.0.1:3000/api/tools/catalog`)
- `HARD_WIRED_CATALOG_TTL_MS` (default: `60000`)
- `HARD_WIRED_CATALOG_STRICT` (`1` to fail hard if remote catalog is unavailable)
- `HARD_WIRED_WEB_BASE_URL` (default: `https://hard-wired.org`)

## Exposed MCP Tools
- `hardwired_tools_list`
- `hardwired_tools_execute`
- `hardwired_artifacts_get_meta`
- `hardwired_artifacts_read`
- `hardwired_artifacts_write_file`

## Large Output Handling
- Inline output is capped by `maxInlineChars` (default `2000`)
- Large output is returned as artifact handle with:
  - `artifactId`
  - `bytes`
  - `charCount`
  - `sha256`
- Use artifact tools to read ranges or write directly to files.

## Execution Modes
- `executionMode: "auto"` (default)
  - Uses core adapter when available, otherwise browser adapter.
- `executionMode: "core"`
  - Forces pure Node adapter.
- `executionMode: "browser"`
  - Forces browser adapter (Playwright path).

## Browser Adapter Inputs
- Text tools (`number-base-converter`, `base64-encoder-decoder`, `url-encoder-decoder`, `hash-generator`, `text-transformer`):
  - `input.value` (string)
  - `input.mode` (optional; depends on tool)
- Image converter:
  - `input.imagePath` (required local file path)
  - `input.outputFormat` (optional: `png|jpg|webp|ico`)
  - `input.conversionSlug` (optional subpath like `png-to-jpg`)
  - `input.quality` (optional for jpg/webp)
