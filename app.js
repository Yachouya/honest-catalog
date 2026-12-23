"use strict";
var R = window.HonestCatalogRuntime;
var state = { manifest: null, network: null, catalog: null, byok: null };

function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}

function loadJson(path) {
  return fetch(path).then(function (r) {
    if (!r.ok) throw new Error("Failed to load " + path + " (" + r.status + ")");
    return r.json();
  });
}

function renderCatalog() {
  document.getElementById("catalog").innerHTML = state.catalog.tools.map(function (t) {
    return '<article class="card"><h3>' + esc(t.name) + '</h3>' +
      '<p class="platform">' + esc(t.platform) + " · " + esc(t.price) + "</p>" +
      "<p>" + esc(t.description) + "</p>" +
      "<p><strong>For:</strong> " + esc(t.audience.join(", ")) + "</p>" +
      "<p><strong>Limits:</strong> " + esc(t.limitations.join("; ")) + "</p>" +
      '<p><a href="' + esc(t.url) + '" rel="noopener">Product page</a></p></article>';
  }).join("");
}

function renderResult(result) {
  var el = document.getElementById("result");
  if (result.type === "claim_verification") {
    var v = result.verification;
    el.innerHTML = "<h3>Claim check: " + esc(v.verdict) + "</h3>" +
      (v.flags.length ? "<ul>" + v.flags.map(function (f) { return "<li>" + esc(f) + "</li>"; }).join("") + "</ul>" : "<p>No unsupported pattern detected.</p>") +
      v.price_checks.map(function (p) { return "<p>Listed price for " + esc(p.tool) + ": " + esc(p.listed_price) + "</p>"; }).join("");
  } else if (!result.matches.length) {
    el.innerHTML = "<h3>No match</h3><p>" + esc(result.message) + "</p>";
  } else {
    el.innerHTML = "<h3>Recommended tools</h3>" + result.matches.map(function (m) {
      return '<article class="card"><h4>' + esc(m.name) + "</h4>" +
        "<p>" + esc(m.description) + "</p>" +
        "<p><strong>Price:</strong> " + esc(m.price) + "</p>" +
        "<p><strong>Why:</strong> " + esc(m.match_reasons.join(", ") || "general relevance") + "</p>" +
        "<p><strong>Limits:</strong> " + esc(m.limitations.join("; ")) + "</p>" +
        '<p><a href="' + esc(m.url) + '" rel="noopener">Product page</a></p></article>';
    }).join("") + '<p class="note">' + esc(result.honesty_note) + "</p>";
  }
  document.getElementById("json-out").textContent = JSON.stringify(result, null, 2);
  document.getElementById("trace-out").textContent = result.trace.map(function (t) {
    return "depth " + t.depth + " · " + t.agent + " · " + t.at_ms + "ms";
  }).join("\n") + "\nprivate_context_sent: []";
}

function runQuery(q) {
  try {
    renderResult(R.runNetwork(state.network, state.catalog, q));
  } catch (e) {
    document.getElementById("result").innerHTML = "<h3>Runtime error</h3><p>" + esc(e.message) + "</p>";
  }
}

document.getElementById("ask-form").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var q = document.getElementById("query").value.trim();
  if (q) runQuery(q);
});
document.querySelectorAll(".examples button").forEach(function (b) {
  b.addEventListener("click", function () {
    document.getElementById("query").value = b.getAttribute("data-q");
    runQuery(b.getAttribute("data-q"));
  });
});
document.getElementById("copy-json").addEventListener("click", function () {
  navigator.clipboard.writeText(document.getElementById("json-out").textContent);
});

/* Peer loading with explicit per-origin consent. */
document.getElementById("peer-demo-url").textContent =
  location.origin + location.pathname.replace(/index\.html$/, "") + "peer/appointment_helper";
document.getElementById("peer-form").addEventListener("submit", function (ev) {
  ev.preventDefault();
  var url = document.getElementById("peer-url").value.trim();
  var out = document.getElementById("peer-result");
  var resolved;
  try { resolved = R.resolvePeerBase(url); } catch (e) { out.textContent = "Invalid URL: " + e.message; return; }
  var ok = window.confirm(
    "Contact peer origin " + resolved.origin + " to fetch its agent-manifest.json?\n" +
    "Purpose: load network '" + resolved.networkName + "' and run it locally in your browser.\n" +
    "No private context and no API key will be sent."
  );
  if (!ok) { out.textContent = "Consent denied. Peer origin was not contacted."; return; }
  loadJson(resolved.base + "agent-manifest.json").then(function (manifest) {
    var entry = R.selectPeerNetwork(manifest, resolved.networkName);
    return loadJson(new URL(entry.hocon, resolved.base).href);
  }).then(function (network) {
    var result = R.runPeerNetwork(network, "How do appointment reminders help a small service business?");
    out.innerHTML = "<h3>Peer result: " + esc(result.network) + "</h3><p>" + esc(result.answer) + "</p>" +
      "<p class='note'>Ran locally. private_context_sent: [] · byok_key_sent_to_peer: false</p>";
  }).catch(function (e) {
    out.innerHTML = "<h3>Peer load failed (fail closed)</h3><p>" + esc(e.message) + "</p>";
  });
});

/* Optional BYOK: key held only in tab memory, never persisted or sent to peers. */
document.getElementById("byok-form").addEventListener("submit", function (ev) {
  ev.preventDefault();
  state.byok = {
    url: document.getElementById("byok-url").value.trim(),
    model: document.getElementById("byok-model").value.trim(),
    key: document.getElementById("byok-key").value
  };
  document.getElementById("byok-status").textContent =
    "BYOK configured for this tab only (router: " + (state.byok.url || "not set") + ", model: " + (state.byok.model || "not set") + "). Deterministic local mode remains available; key is never sent to peer sites.";
});
document.getElementById("byok-clear").addEventListener("click", function () {
  state.byok = null;
  document.getElementById("byok-key").value = "";
  document.getElementById("byok-status").textContent = "Deterministic local mode active.";
});

Promise.all([loadJson("agent-manifest.json"), loadJson("honestcatalog.network.json"), loadJson("catalog.json")])
  .then(function (parts) {
    state.manifest = parts[0]; state.network = parts[1]; state.catalog = parts[2];
    var errors = R.validateManifest(state.manifest).concat(R.validateNetwork(state.network));
    if (errors.length) throw new Error(errors.join("; "));
    renderCatalog();
    runQuery("reconcile shipping credits from my 3PL");
  })
  .catch(function (e) {
    document.getElementById("result").innerHTML =
      "<h3>Could not load agent network</h3><p>" + esc(e.message) +
      "</p><p>Serve this folder over HTTP(S) — browsers block JSON fetch from file:// pages. Example: <code>python3 -m http.server</code></p>";
  });
