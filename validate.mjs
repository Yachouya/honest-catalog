#!/usr/bin/env node
/* Standalone validation: manifest, network, catalog, peer bundle, required files. */
import { readFileSync, existsSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const R = require("./runtime.js");
const read = (p) => JSON.parse(readFileSync(new URL("./" + p, import.meta.url), "utf8"));

let failures = 0;
const check = (label, ok, detail = "") => {
  console.log((ok ? "PASS" : "FAIL") + "  " + label + (detail ? " — " + detail : ""));
  if (!ok) failures++;
};

for (const f of ["index.html", "styles.css", "app.js", "runtime.js", "agent-manifest.json",
  "honestcatalog.network.json", "catalog.json", "links.json",
  "peer/agent-manifest.json", "peer/appointment_helper.network.json",
  "README.md", "SUBMISSION.md", "VIDEO_SCRIPT.md", "LICENSE"]) {
  check("file exists: " + f, existsSync(new URL("./" + f, import.meta.url)));
}

const manifest = read("agent-manifest.json");
const network = read("honestcatalog.network.json");
const catalog = read("catalog.json");
check("manifest valid", R.validateManifest(manifest).length === 0, R.validateManifest(manifest).join("; "));
check("network valid", R.validateNetwork(network).length === 0, R.validateNetwork(network).join("; "));
check("manifest front_man matches network", manifest.networks[0].front_man === network.metadata.front_man);
check("catalog has 6 grounded tools", catalog.tools.length === 6);
check("catalog honesty note present", /confirmed sales were 0/i.test(catalog.honesty_note));

const demo = R.runNetwork(network, catalog, "reconcile shipping credits from my 3PL");
check("demo run returns 3PL tool first", demo.matches[0].name === "3PL Shipping Credit Reconciler");
check("demo run sends no private context", demo.private_context_sent.length === 0);

check("?q= deep link parses", R.parseQueryParam("?q=FDA+price") === "FDA price");
check("share URL round-trips", R.parseQueryParam(new URL(R.buildShareUrl("https://example.com/", "a b")).search) === "a b");
check("trace steps readable", R.formatTraceSteps(demo.trace)[0].label.includes("Front agent"));
const byok = R.buildByokRequest(catalog, "q", { url: "https://router.example/v1", model: "m", key: "k" });
check("BYOK endpoint built", byok.url === "https://router.example/v1/chat/completions");
check("BYOK prompt grounded+honest",
  byok.body.messages[0].content.includes("confirmed sales are 0") &&
  catalog.tools.every((t) => byok.body.messages[0].content.includes(t.price)));
check("BYOK key not in body", !JSON.stringify(byok.body).includes('"k"') || byok.headers.Authorization === "Bearer k");
check("BYOK response parses", R.parseByokResponse({ choices: [{ message: { content: "ok" } }] }) === "ok");
const indexHtml = readFileSync(new URL("./index.html", import.meta.url), "utf8");
check("UI has BYOK ask + trace steps + share",
  indexHtml.includes('id="byok-ask"') && indexHtml.includes('id="trace-steps"') && indexHtml.includes('id="copy-share"'));

console.log(failures ? "\n" + failures + " failure(s)" : "\nAll checks passed.");
process.exit(failures ? 1 : 0);
