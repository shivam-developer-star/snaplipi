# SnapLipi privacy notes

SnapLipi 1.1.2 processes captures and comparisons locally. It has no analytics, advertising SDK, third-party server, content scripts or account login. The website being captured can still make its own network requests.

## Chrome permissions

- **activeTab** supplies the clicked tab's details when you invoke SnapLipi.
- **debugger** is a powerful permission. SnapLipi attaches to the selected tab to measure the page and capture screenshots using Chrome's debugging protocol. Chrome may display a debugging notice. SnapLipi attempts to detach as soon as capture finishes or fails.
- **storage** passes a one-time task containing the tab ID, title and simplified address through Chrome's in-memory session storage. The editor removes the task when it opens. Tasks interrupted before pickup may remain until Chrome clears the session.

## What stays and what leaves

The editor holds original pixels, edits and any comparison in memory. Close the editor to discard them. A local comparison does not upload the image. A saved file or clipboard item can persist after you close the tab and may be synchronized by your own settings.

PNG, JPG, PDF, copied images and Daydesk attachments use the edited screenshot. Redaction is manual and can be undone in the open editor. Existing downloads and copies remain unchanged. The comparison overlay is excluded from exports.

The issue template and Daydesk JSON include the browser user agent and output dimensions. Including the page title and URL is off by default. If enabled, HTTP(S) query strings, credentials and URL fragments are omitted. The title and path may still contain private information. Check them and the visible screenshot before sharing.

Maintained by [@shivam-developer-star](https://github.com/shivam-developer-star) · [MIT License](LICENSE)
