# Screenshots for the Devpost submission

Status 2026-12-23: **not captured yet.** The only Chromium binary in the
build environment (`/opt/meta-chromium/chrome`) refuses headless startup
("Hatch WebGL domain policy is required for browser startup"), and no
`chromium`/`google-chrome`/`firefox` is installed. No fake screenshots
were created. Capture these from the live site or a local server with any
real browser:

1. `01-homepage-discovery.png` — open
   `https://yachouya.github.io/honest-catalog/?q=reconcile%20shipping%20credits%20from%20my%203PL`
   (deep link prefills + runs); recommendation card and readable trace
   steps visible, desktop width.
2. `02-claim-verification.png` — open
   `https://yachouya.github.io/honest-catalog/?q=Verify%20this%20claim%3A%20Workflow%20Payload%20Guardian%20has%20thousands%20of%20customers%20and%20guarantees%20savings`;
   unsupported-claim flags visible.
3. `03-catalog.png` — public catalog grid with tool cards, prices+units,
   audiences, limitations, and product links visible.
4. `03-mobile.png` (optional) — same homepage at ~390px width.

Keep personal browser UI (bookmarks, other tabs, notifications) out of frame.
