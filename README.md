# HonestCatalog — Open Agent Directory for US Business Automation

A public **open agentic website** built for the [Cognizant Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (deadline 11 January 2027, 16:00 UTC).

HonestCatalog agentifies discovery and trust for a small catalog of US business automation tools. A visitor — human or agent — describes a business problem, and a portable multi-agent network running **entirely in the browser** returns grounded tool recommendations with prices, limitations, and transparent match reasons. A trust agent checks marketing claims against catalog facts and flags unsupported sales/savings/guarantee claims.

**Honest by design:** no sales, customers, savings, or revenue are claimed for any tool in the catalog. Confirmed sales were 0 and confirmed revenue was $0 as of 2026-12-12. Prices were listed on 2026-12-09 and may change.

## How it maps to the specification

| Spec requirement | Implementation |
|---|---|
| `agent-manifest.json` with name, `front_man`, `hocon` | [`agent-manifest.json`](agent-manifest.json) — network `honestcatalog`, front agent `honestcatalog_guide` |
| Resolved, data-only network definition (JSON serialization of the Neuro SAN model) | [`honestcatalog.network.json`](honestcatalog.network.json) — front agent delegates to discovery, trust, and pricing specialists |
| Browser runtime executing the graph in JavaScript | [`runtime.js`](runtime.js) — validates before running, bounded execution (invocations/depth/time), observable trace, fail-closed errors |
| Interface for users/agents | [`index.html`](index.html) + [`app.js`](app.js) — ask box, example queries, catalog, structured JSON output other agents can copy/consume |
| Grounded capability via registered local site action | `search_catalog` and `verify_claim` read-only site actions over [`catalog.json`](catalog.json) |
| Peer loading with consent, exact name match, local execution | Peer loader UI + `resolvePeerBase` / `selectPeerNetwork` / `runPeerNetwork`; demo peer in [`peer/`](peer/) |
| Private context deny-by-default; BYOK key never to peers | `private_context_sent: []` on every result; optional BYOK holds the key only in tab memory, sends it only to the visitor's router, never persisted/logged |
| Pluggable inference | Default deterministic local mode (zero cost, no key, nothing leaves the browser) + working optional BYOK: “Ask with my router” POSTs OpenAI-compatible `/chat/completions` with grounded catalog facts + honesty rules; errors/CORS fall back to deterministic mode |
| Shareable deep links + readable trace | `?q=` prefills and runs a query; execution trace rendered as readable steps plus structured JSON |
| Peer link map | [`links.json`](links.json) |

## Run locally

Browsers block JSON `fetch` from `file://`, so serve the folder:

```sh
cd honest-catalog-ready
python3 -m http.server 8000
# open http://localhost:8000/
```

## Test

```sh
node validate.mjs
node --test tests/test.mjs
```

## Hosting (zero cost)

Any static HTTPS host works (e.g. GitHub Pages, Netlify, Vercel free tiers). Cross-origin peer callers need CORS on the public JSON artifacts; GitHub Pages serves `Access-Control-Allow-Origin: *` by default, and [`_headers`](_headers) covers Netlify-style hosts. Keep the site public and free through the judging period (ends 18 January 2027).

## Catalog

Six grounded tools: five Apify Actors (US GovCon Bid Qualifier, 3PL Shipping Credit Reconciler, FDA 510(k) Medical Device Market Intelligence, US Federal Prompt Payment Interest Reconciler, US BLS Contract Price Escalation Auditor) and Workflow Payload Guardian on MCPize. Each entry lists price, audience, inputs/outputs, and limitations. Product pages: https://apify.com/tyach and https://mcpize.com/mcp/workflow-payload-guardian

## License

MIT — see [LICENSE](LICENSE).
