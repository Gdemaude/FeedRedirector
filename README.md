## Feed Redirector

This WebExtension for Firefox intercepts outgoing requests and redirects them based on a simple ruleset. The rules are oriented to redirect "Algorithmic feeds" to Social Networks to the "Subsription feed" of those sites.

3 sites currently redirected:

Youtube
Facebook 
Instagram

### Rule Format

Rules live in `redirects.json`. Each rule supports:

- `matchType`: `equals` (default), `prefix`, or `regex`.
- `from`: URL string or regular expression (for `regex`).
- `to`: destination URL. For regex rules you can use capture groups such as `$1`.
- `preservePath` (optional): available for `prefix` rules. When `true`, the remainder of the matched URL is appended to `to`.

Example:

```json
[
  {
    "matchType": "equals",
    "from": "https://example.com/old",
    "to": "https://example.com/new"
  },
  {
    "matchType": "prefix",
    "from": "https://legacy.example.com/docs/",
    "to": "https://docs.example.com/articles/",
    "preservePath": true
  },
  {
    "matchType": "regex",
    "from": "^https://stage\\.(.*)$",
    "to": "https://prod.$1"
  }
]
```

Whenever you edit the file, reload the extension to apply the changes. You can also push rules into `browser.storage.local` under the `redirectRules` key if you want to manage them programmatically; those take precedence over the JSON defaults.

### Loading the Extension

1. Open `about:debugging` in Firefox.
2. Choose **This Firefox**.
3. Click **Load Temporary Add-on…** and select the `manifest.json` file inside this folder.
4. Trigger some of the URLs defined in `redirects.json` to verify they jump to the expected target.

### Development Notes

- Redirection is handled in `src/background.js`.
- The extension requests `webRequest` and `webRequestBlocking` so it can synchronously cancel and redirect requests.
- Firefox caches background scripts aggressively. After editing code or rules, hit **Reload** in the `about:debugging` panel.
