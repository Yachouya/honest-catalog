/* HonestCatalog browser runtime.
   Executes the published agent network locally in the browser:
   - parses and validates the manifest + network definition before any run
   - runs the front agent, which delegates to specialist agents
   - dispatches only registered, read-only local site actions
   - enforces bounded execution (invocations, depth, elapsed time)
   - peer networks load only after explicit user consent, run locally,
     and receive no private context and no BYOK key
   Default mode is deterministic and zero-cost: no API key, no account,
   no data leaves the browser. Optional BYOK config is interface-only in
   this build; the deterministic path always remains available. */
(function (global) {
  "use strict";

  var LIMITS = { maxInvocations: 12, maxDepth: 3, maxElapsedMs: 10000 };

  function validateNetwork(network) {
    var errors = [];
    if (!network || typeof network !== "object") return ["network is not an object"];
    if (!network.metadata || !network.metadata.name) errors.push("metadata.name missing");
    if (!Array.isArray(network.tools) || network.tools.length === 0) errors.push("tools missing");
    var names = {};
    (network.tools || []).forEach(function (t) {
      if (!t.name) errors.push("agent without name");
      else if (names[t.name]) errors.push("duplicate agent: " + t.name);
      names[t.name] = true;
      if (!t.function || !t.function.description) errors.push("agent " + t.name + " missing function.description");
    });
    var front = network.metadata && network.metadata.front_man;
    if (!front || !names[front]) errors.push("front_man missing or not a defined agent: " + front);
    (network.tools || []).forEach(function (t) {
      (t.tools || []).forEach(function (ref) {
        if (typeof ref === "string" && !names[ref] && !/^https?:\/\//.test(ref)) {
          errors.push("agent " + t.name + " references unknown agent/tool: " + ref);
        }
      });
    });
    return errors;
  }

  function validateManifest(manifest) {
    var errors = [];
    if (!manifest || !Array.isArray(manifest.networks) || manifest.networks.length === 0) {
      return ["manifest.networks missing"];
    }
    manifest.networks.forEach(function (n) {
      if (!n.name) errors.push("network entry missing name");
      if (!n.front_man) errors.push("network " + n.name + " missing front_man");
      if (!n.hocon) errors.push("network " + n.name + " missing hocon location");
    });
    return errors;
  }

  function tokenize(text) {
    return String(text || "").toLowerCase().split(/[^a-z0-9()]+/).filter(Boolean);
  }

  function searchCatalog(catalog, query) {
    var q = String(query || "").toLowerCase();
    var tokens = tokenize(q);
    var scored = catalog.tools.map(function (tool) {
      var score = 0; var reasons = [];
      tool.keywords.forEach(function (kw) {
        if (q.indexOf(kw.toLowerCase()) !== -1) { score += 3; reasons.push("keyword: " + kw); }
      });
      tool.audience.forEach(function (a) {
        tokenize(a).forEach(function (w) {
          if (w.length > 3 && tokens.indexOf(w) !== -1) { score += 1; reasons.push("audience: " + a); }
        });
      });
      tokenize(tool.name + " " + tool.description).forEach(function (w) {
        if (w.length > 3 && tokens.indexOf(w) !== -1) score += 1;
      });
      return { tool: tool, score: score, reasons: Array.from(new Set(reasons)).slice(0, 4) };
    }).filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });
    return scored;
  }

  var UNSUPPORTED = [
    { pattern: /(\b(sales|sold|revenue|customers?|clients?|users?)\b[^.]*\b(\d|thousands?|millions?|hundreds?)\b)|(\b(\d[\d,]*|thousands?|millions?|hundreds?)\b[^.]*\b(customers?|clients?|users?|sales)\b)/i, label: "sales/customer volume claim" },
    { pattern: /\b(save|savings?|saved)\b[^.]*(\$|%|percent|hours?)/i, label: "savings claim" },
    { pattern: /\bguarantee[ds]?\b/i, label: "guarantee claim" },
    { pattern: /\b(best|#1|number one|leading)\b/i, label: "superlative claim" }
  ];

  function verifyClaim(catalog, claim) {
    var text = String(claim || "");
    var flags = [];
    UNSUPPORTED.forEach(function (u) {
      if (u.pattern.test(text)) flags.push(u.label + " is unsupported: confirmed sales are 0 and confirmed revenue is $0 as of 2026-12-12.");
    });
    var mentioned = catalog.tools.filter(function (t) {
      return text.toLowerCase().indexOf(t.name.toLowerCase()) !== -1;
    });
    var priceChecks = mentioned.map(function (t) {
      return { tool: t.name, listed_price: t.price, url: t.url };
    });
    return {
      claim: text,
      verdict: flags.length ? "unsupported" : "no unsupported pattern detected; still verify against the product page",
      flags: flags,
      price_checks: priceChecks
    };
  }

  function runNetwork(network, catalog, query, trace) {
    trace = trace || [];
    var errors = validateNetwork(network);
    if (errors.length) throw new Error("Invalid network: " + errors.join("; "));
    var started = Date.now();
    var invocations = 0;
    function invoke(agentName, depth) {
      invocations += 1;
      if (invocations > LIMITS.maxInvocations) throw new Error("Execution limit exceeded: max agent invocations");
      if (depth > LIMITS.maxDepth) throw new Error("Execution limit exceeded: max depth");
      if (Date.now() - started > LIMITS.maxElapsedMs) throw new Error("Execution limit exceeded: max elapsed time");
      trace.push({ agent: agentName, depth: depth, at_ms: Date.now() - started });
      var agent = network.tools.filter(function (t) { return t.name === agentName; })[0];
      if (!agent) throw new Error("Unknown agent: " + agentName);
      return agent;
    }
    var front = invoke(network.metadata.front_man, 0);
    var isClaim = /\b(claim|verify|true|trust|guarantee|sales|revenue)\b/i.test(query) && query.length > 40;
    var isPrice = /\b(price|cost|how much|pricing|pay)\b/i.test(query);
    (front.tools || []).forEach(function (name) { invoke(name, 1); });
    var result;
    if (isClaim) {
      invoke("verify_claim", 2);
      result = { type: "claim_verification", verification: verifyClaim(catalog, query) };
    } else {
      invoke("search_catalog", 2);
      var matches = searchCatalog(catalog, query);
      result = {
        type: isPrice ? "price_lookup" : "tool_discovery",
        query: query,
        matches: matches.map(function (m) {
          return {
            name: m.tool.name, platform: m.tool.platform, url: m.tool.url,
            price: m.tool.price, description: m.tool.description,
            limitations: m.tool.limitations, match_reasons: m.reasons, score: m.score
          };
        }),
        honesty_note: catalog.honesty_note
      };
      if (!matches.length) result.message = "No catalog tool matches this need. No recommendation is made rather than inventing one.";
    }
    result.network = network.metadata.name;
    result.front_agent = front.name;
    result.trace = trace;
    result.private_context_sent = [];
    return result;
  }

  /* Peer loading: consent is enforced by the caller UI. The peer manifest
     must contain an exact network-name match; the peer network definition
     is validated, then run locally. No private context, no BYOK key. */
  function resolvePeerBase(peerUrl) {
    var u = new URL(peerUrl);
    var parts = u.pathname.split("/").filter(Boolean);
    var networkName = parts.pop();
    var base = u.origin + "/" + (parts.length ? parts.join("/") + "/" : "");
    return { base: base, networkName: networkName, origin: u.origin };
  }

  function selectPeerNetwork(manifest, networkName) {
    var errors = validateManifest(manifest);
    if (errors.length) throw new Error("Invalid peer manifest: " + errors.join("; "));
    var entry = manifest.networks.filter(function (n) { return n.name === networkName; })[0];
    if (!entry) throw new Error("Peer manifest has no exact network match for: " + networkName);
    return entry;
  }

  function runPeerNetwork(network, query) {
    var errors = validateNetwork(network);
    if (errors.length) throw new Error("Invalid peer network: " + errors.join("; "));
    var front = network.tools.filter(function (t) { return t.name === network.metadata.front_man; })[0];
    return {
      type: "peer_result",
      network: network.metadata.name,
      front_agent: front.name,
      query: query,
      answer: front.grounded_answer || front.function.description,
      private_context_sent: [],
      byok_key_sent_to_peer: false
    };
  }

  var api = {
    LIMITS: LIMITS,
    validateNetwork: validateNetwork,
    validateManifest: validateManifest,
    searchCatalog: searchCatalog,
    verifyClaim: verifyClaim,
    runNetwork: runNetwork,
    resolvePeerBase: resolvePeerBase,
    selectPeerNetwork: selectPeerNetwork,
    runPeerNetwork: runPeerNetwork
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.HonestCatalogRuntime = api;
})(typeof window !== "undefined" ? window : globalThis);
