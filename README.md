# SnapLipi – Full Page Screenshot

Capture a full webpage in Chrome, mark the problem and send a reviewed screenshot to a teammate. No account or backend is needed. SnapLipi works independently of Daydesk.

**Created and maintained by [Shivam Dutt](https://github.com/shivam-developer-star) (@shivam-developer-star)** · [Original repository](https://github.com/shivam-developer-star/snaplipi)

![SnapLipi with an annotated release checklist and a redacted contact](preview.png)

## Try it

1. Download the project and extract it. Open `chrome://extensions` on desktop Chrome.
2. Enable **Developer mode**, click **Load unpacked** and choose the `extension` directory containing `manifest.json`. For a packaged extension ZIP, choose the extracted directory containing the manifest.
3. Pin **SnapLipi**. On a regular webpage, load any lazy images, then click the icon. The suggested shortcut is **Alt+Shift+S**. If Chrome has a conflict, set your own shortcut in `chrome://extensions/shortcuts`.
4. The editor opens in a new tab. Download PNG for a lossless image, JPG for a compressed image, or PDF for an A4 image document. Long captures can span multiple PDF pages.

## Review a change

- **Compare** a previous PNG, JPG or WebP with the current screenshot of the same pixel size. Pink marks pixels where any RGB channel differs by more than 24 out of 255. Compare before marking up the page. Changes in antialiasing or live content can affect the result.
- **Crop** to the relevant area. Use **Redact** to cover private details with solid blocks. Use **Arrow**, **Box** and **Text** to explain the issue. Drawings and crops clear the comparison. The pink preview overlay stays out of exports.
- **Copy issue template** puts editable Markdown on the clipboard. Paste it into a GitHub issue, add the steps, and attach the reviewed image separately. SnapLipi does not submit the issue.
- **Daydesk attachment** exports the edited PNG inside a JSON file for Daydesk → Bug reports. The page title and URL are optional. Review the image, text and browser details before sharing.

## Keyboard shortcuts

| Keys | Action |
| --- | --- |
| V / C / R | Move / Crop / Redact |
| A / B / T | Arrow / Box / Text |
| Ctrl or Cmd + Z | Undo |
| Ctrl or Cmd + Shift + Z | Redo |
| Esc | Cancel a drawing and switch to Move |

## Limits and privacy

- Chrome settings, the Chrome Web Store, restricted tabs and some viewers cannot be captured. Close DevTools on the source tab if capture fails. File URLs require separate permission in Chrome.
- Only the rendered document is captured. Infinite feeds, scrollable panels, sticky elements and elements waiting for a scroll event may look different.
- Very large captures are divided into parts in reading order. Select and download each part separately. Each keeps its own edit history until the tab closes. A size limit protects browser memory.
- A PDF contains flattened image slices. Text is not searchable and page breaks can split content. Use PNG to preserve individual pixels.
- [Read about permissions and data handling](PRIVACY.md). Masking is manual. Check all parts before sharing.

## Development

Edit the files in `extension/` and click **Reload** on the SnapLipi card in `chrome://extensions`. Capture again to open a fresh editor.

Build a ZIP from the repository root with PowerShell. The ZIP name is retained for the Daydesk download integration.

```powershell
New-Item -ItemType Directory -Force -Path .\dist | Out-Null
python -B tests/check_license.py
if ($LASTEXITCODE -ne 0) { throw 'License check failed' }
Compress-Archive -Path .\extension\* -DestinationPath .\dist\Daydesk-Chrome.zip -Force
```

The license check uses only the Python standard library. It verifies that the extension and repository include the same copyright and permission notices.

The optional browser test uses Python 3.11+, Playwright, Pillow and pypdf. Install these in a development environment. The extension has no runtime dependencies.

```powershell
python -m pip install playwright pillow pypdf
python -m playwright install chromium
python -B tests/smoke.py
```

Set `SNAPLIPI_CHROMIUM` to an existing Playwright Chromium executable to use that build. The test launches a temporary profile and calls the toolbar action handler with a synthetic tab. It verifies real capture, edits, export formats, privacy defaults, comparison, clipboard controls and tall page handling. Use the toolbar manually to check the browser permission prompt and shortcut on your platform.

For bug reports, include your browser version, viewport, zoom level, reproduction steps and an example made with public or synthetic data. Remove any personal information first.

## License

Copyright © 2026 Shivam Dutt (@shivam-developer-star).

SnapLipi is distributed under the [MIT License](LICENSE). Keep the copyright and permission notices with copies or substantial portions of the software. The extension includes the [same license](extension/LICENSE.txt) for offline use. This notice covers the software and makes no claim to the content of captured pages.
