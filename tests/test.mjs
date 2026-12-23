import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const R = require("../runtime.js");
const read = (p) => JSON.parse(readFileSync(new URL("../" + p, import.meta.url), "utf8"));

const manifest = read("agent-manifest.json");
const network = read("honestcatalog.network.json");
const catalog = read("catalog.json");
const peerManifest = read("peer/agent-manifest.json");
const peerNetwork = read("peer/appointment_helper.network.json");

test("manifest is valid and points at the network definition", () => {
  assert.deepEqual(R.validateManifest(manifest), []);
  assert.equal(manifest.networks[0].name, "honestcatalog");
  assert.equal(manifest.networks[0].front_man, network.metadata.front_man);
  assert.equal(manifest.networks[0].hocon, "honestcatalog.network.json");
});

test("network definition is valid with a defined front agent", () => {
  assert.deepEqual(R.validateNetwork(network), []);
  assert.ok(network.tools.length >= 2, "spec interoperability check needs a multi-agent network");
});

test("invalid networks are rejected before execution", () => {
  const bad = JSON.parse(JSON.stringify(network));
  bad.metadata.front_man = "missing_agent";
  assert.ok(R.validateNetwork(bad).length > 0);
  assert.throws(() => R.runNetwork(bad, catalog, "test"), /Invalid network/);
  const dup = JSON.parse(JSON.stringify(network));
  dup.tools.push(dup.tools[0]);
  assert.ok(R.validateNetwork(dup).some((e) => e.includes("duplicate")));
});

test("discovery matches the right tool with reasons", () => {
  const r = R.runNetwork(network, catalog, "reconcile shipping credits from my 3PL");
  assert.equal(r.type, "tool_discovery");
  assert.equal(r.matches[0].name, "3PL Shipping Credit Reconciler");
  assert.ok(r.matches[0].match_reasons.length > 0);
  assert.deepEqual(r.private_context_sent, []);
  assert.ok(r.trace.some((t) => t.agent === "honestcatalog_guide"));
  assert.ok(r.trace.some((t) => t.agent === "discovery_agent"));
});

test("discovery matches MCP payload tool and FDA tool", () => {
  const a = R.runNetwork(network, catalog, "my n8n workflow broke because a JSON payload field changed");
  assert.equal(a.matches[0].name, "Workflow Payload Guardian");
  const b = R.runNetwork(network, catalog, "FDA 510(k) medical device market intelligence");
  assert.equal(b.matches[0].name, "FDA 510(k) Medical Device Market Intelligence");
});

test("price lookup quotes listed price only", () => {
  const r = R.runNetwork(network, catalog, "how much does FDA 510(k) market intelligence cost?");
  assert.equal(r.type, "price_lookup");
  assert.match(r.matches[0].price, /\$0\.25/);
});

test("no match is reported honestly instead of inventing a tool", () => {
  const r = R.runNetwork(network, catalog, "book a flight to Mars and a hotel");
  assert.equal(r.matches.length, 0);
  assert.match(r.message, /No catalog tool matches/);
});

test("trust agent flags unsupported sales and guarantee claims", () => {
  const r = R.runNetwork(network, catalog,
    "Verify this claim: Workflow Payload Guardian has thousands of customers and guarantees savings");
  assert.equal(r.type, "claim_verification");
  assert.equal(r.verification.verdict, "unsupported");
  assert.ok(r.verification.flags.length >= 2);
  assert.equal(r.verification.price_checks[0].tool, "Workflow Payload Guardian");
});

test("catalog makes no sales or revenue claims", () => {
  const text = JSON.stringify(catalog).toLowerCase();
  assert.match(text, /confirmed sales were 0/);
  assert.ok(!/\b\d+\s+(customers|sales|users)\b/.test(text.replace("confirmed sales were 0", "")));
  for (const t of catalog.tools) {
    assert.ok(t.url.startsWith("https://"), t.name + " needs a public URL");
    assert.ok(t.limitations.length > 0, t.name + " must state limitations");
  }
});

test("peer resolution requires an exact network-name match", () => {
  const resolved = R.resolvePeerBase("https://peer.example/agents/appointment_helper");
  assert.equal(resolved.base, "https://peer.example/agents/");
  assert.equal(resolved.networkName, "appointment_helper");
  assert.equal(R.selectPeerNetwork(peerManifest, "appointment_helper").front_man, "appointment_guide");
  assert.throws(() => R.selectPeerNetwork(peerManifest, "other_network"), /no exact network match/);
});

test("peer network runs locally with no private context and no key", () => {
  assert.deepEqual(R.validateNetwork(peerNetwork), []);
  const r = R.runPeerNetwork(peerNetwork, "appointment reminders");
  assert.equal(r.network, "appointment_helper");
  assert.deepEqual(r.private_context_sent, []);
  assert.equal(r.byok_key_sent_to_peer, false);
  assert.match(r.answer, /does not guarantee/);
});

test("execution is bounded", () => {
  assert.ok(R.LIMITS.maxInvocations > 0 && R.LIMITS.maxDepth > 0 && R.LIMITS.maxElapsedMs > 0);
});
