# Devpost submission draft — HonestCatalog

> Draft only. Nothing has been registered, hosted, or submitted. Yu must create the Devpost account, host the site, record the video, and submit before **11 January 2027, 16:00 UTC** (8:00 am Pacific).

## Project name
HonestCatalog — Open Agent Directory for US Business Automation

## Tagline
Discover and trust-check business automation tools through a portable agent network that runs in your browser.

## Description (paste into Devpost)

HonestCatalog is a public open agentic website that agentifies discovery and trust for US business automation tools.

The problem: agent marketplaces and tool directories are full of unverifiable claims. A human or an agent choosing a tool cannot easily tell what it actually does, what it costs, what its limits are, or whether its marketing claims are supported.

HonestCatalog publishes a portable multi-agent network (`honestcatalog.network.json`) and a manifest (`agent-manifest.json`) following the worldwide agentic web MVP specification. The front agent, `honestcatalog_guide`, delegates to three specialists — discovery, trust, and pricing — which call registered read-only site actions over a public, grounded catalog. The whole network runs in the visitor's browser with a deterministic local runtime: no account, no API key, no cost, and no data leaves the browser in default mode. An optional bring-your-own-key mode actually calls the visitor's own OpenAI-compatible router (“Ask with my router”) with grounded catalog facts and honesty rules in the system prompt; the key stays in tab memory, goes only to that router, is never sent to peer sites or persisted, and any router/CORS error falls back clearly to deterministic mode. Shareable `?q=` deep links prefill and run a query, and the execution trace is shown as readable steps as well as JSON.

Trust is the differentiator. Every catalog entry states price, audience, inputs, outputs, and limitations. The trust agent checks marketing claims against catalog facts and flags unsupported sales, savings, customer, or guarantee claims. The catalog itself claims no sales or revenue: confirmed sales were 0 and confirmed revenue was $0 as of 2026-12-12. Recommendations show transparent match reasons, and when nothing matches, the network says so instead of inventing a tool. Results are also emitted as structured JSON so other agents can consume them.

The site also demonstrates spec composition: a peer network can be loaded from another origin only after explicit user consent, must match the requested network name exactly in the peer manifest, is validated before execution, runs locally in the caller's browser, and receives no private context and no API key. A small demo peer network is bundled. Execution is bounded (invocations, depth, elapsed time) with an observable trace and fail-closed errors.

The catalog covers six real tools: five Apify Actors for US GovCon bid qualification, 3PL shipping-credit reconciliation, FDA 510(k) market intelligence, federal prompt-payment interest reconciliation, and BLS contract price-escalation auditing, plus Workflow Payload Guardian, an MCP server that detects breaking JSON payload changes.

## Built with
HTML, CSS, vanilla JavaScript, JSON, Neuro SAN-style agent network definition, browser runtime, MIT license. No build step, no backend, zero hosting cost on a static free tier.

## Links to fill in before submitting
- Public site URL: [YU: after hosting]
- Manifest URL: [site]/agent-manifest.json
- Network definition URL: [site]/honestcatalog.network.json
- Code repository: [YU: public repo URL, if published]
- Demo video (YouTube, public, under 2 minutes, yu narrating): [YU: after recording]

## Screenshots to attach
See `screenshots/README.md` for the exact three shots.

## Eligibility note
Official rules exclude residents of Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, and comprehensively OFAC-sanctioned countries. Morocco is not listed as excluded. Entrant must be at least the age of majority where they reside. All materials in English. Project created during the submission period (started 11 November 2026; this project was built 12 December 2026).
