// Background script that intercepts network requests and performs redirects
// based on declarative rules defined by the user.

const DEFAULT_RULES_PATH = "redirects.json";
const STORAGE_KEY = "redirectRules";

let activeRules = [];

function normalizeRule(rawRule) {
  if (!rawRule || !rawRule.to) {
    return null;
  }

  const matchType = (rawRule.matchType || "equals").toLowerCase();

  if (matchType === "regex") {
    if (typeof rawRule.from !== "string" || rawRule.from.trim() === "") {
      return null;
    }

    try {
      const compiled = new RegExp(rawRule.from);
      return {
        matchType,
        destination: rawRule.to,
        compiledRegex: compiled
      };
    } catch (error) {
      console.error("Invalid regex in redirect rule:", rawRule.from, error);
      return null;
    }
  }

  if (typeof rawRule.from !== "string" || rawRule.from.length === 0) {
    return null;
  }

  return {
    matchType: matchType === "prefix" ? "prefix" : "equals",
    source: rawRule.from,
    destination: rawRule.to,
    preservePath: Boolean(rawRule.preservePath)
  };
}

function normalizeRules(ruleList) {
  return (ruleList || [])
    .map(normalizeRule)
    .filter((rule) => rule !== null);
}

function resolveRedirect(url) {
  for (const rule of activeRules) {
    if (rule.matchType === "equals" && url === rule.source) {
      return rule.destination;
    }

    if (rule.matchType === "prefix" && url.startsWith(rule.source)) {
      if (rule.preservePath) {
        return rule.destination + url.substring(rule.source.length);
      }

      return rule.destination;
    }

    if (rule.matchType === "regex" && rule.compiledRegex.test(url)) {
      return url.replace(rule.compiledRegex, rule.destination);
    }
  }

  return null;
}

async function loadDefaultRules() {
  try {
    const resourceUrl = browser.runtime.getURL(DEFAULT_RULES_PATH);
    const response = await fetch(resourceUrl);

    if (!response.ok) {
      console.warn("Failed to load default redirect rules:", response.status);
      return [];
    }

    const parsed = await response.json();
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Unable to load default redirect rules:", error);
    return [];
  }
}

async function loadRules() {
  try {
    const stored = await browser.storage.local.get(STORAGE_KEY);

    if (stored && Array.isArray(stored[STORAGE_KEY]) && stored[STORAGE_KEY].length > 0) {
      activeRules = normalizeRules(stored[STORAGE_KEY]);
      return;
    }
  } catch (error) {
    console.error("Unable to read redirect rules from storage:", error);
  }

  const defaults = await loadDefaultRules();
  activeRules = normalizeRules(defaults);
}

browser.runtime.onInstalled.addListener(loadRules);
browser.runtime.onStartup.addListener(loadRules);
loadRules();

browser.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && STORAGE_KEY in changes) {
    activeRules = normalizeRules(changes[STORAGE_KEY].newValue);
  }
});

browser.webRequest.onBeforeRequest.addListener(
  (details) => {
    const redirectUrl = resolveRedirect(details.url);
    return redirectUrl ? { redirectUrl } : {};
  },
  { urls: ["<all_urls>"] },
  ["blocking"]
);
