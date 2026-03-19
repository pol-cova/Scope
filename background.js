// background.js — Scope Extension Service Worker
// Handles context menu registration, lookup routing, and side panel control.

// ─── Doc Sources ────────────────────────────────────────────────────────────

const SOURCES = {
  devdocs: {
    name: 'DevDocs',
    buildUrl: (q) => `https://devdocs.io/#q=${encodeURIComponent(q)}`,
    supportsEmbed: true,   // devdocs.io allows iframe embedding
  },
  mdn: {
    name: 'MDN',
    buildUrl: (q) => `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(q)}`,
    supportsEmbed: false,  // MDN sends X-Frame-Options: DENY
  },
  caniuse: {
    name: 'Can I Use',
    buildUrl: (q) => `https://caniuse.com/?search=${encodeURIComponent(q)}`,
    supportsEmbed: false,  // caniuse blocks iframes
  },
  python: {
    name: 'Python Docs',
    buildUrl: (q) => `https://docs.python.org/3/search.html?q=${encodeURIComponent(q)}`,
    supportsEmbed: true,   // Python docs allow embedding
  },
  cppreference: {
    name: 'cppreference',
    buildUrl: (q) => `https://en.cppreference.com/mwiki/index.php?title=Special%3ASearch&search=${encodeURIComponent(q)}`,
    supportsEmbed: false,  // MediaWiki blocks iframes
  },
};

// ─── Initialization ──────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  // Register the right-click context menu item.
  // %s is replaced by Chrome with the selected text.
  chrome.contextMenus.create({
    id: 'scope-lookup',
    title: 'Scope: Look up "%s"',
    contexts: ['selection'],
  });

  // Seed defaults without overwriting existing prefs
  chrome.storage.sync.get({ preferredSource: 'devdocs' }, (existing) => {
    chrome.storage.sync.set(existing);
  });
});

// ─── Context Menu Handler ────────────────────────────────────────────────────
//
// IMPORTANT: chrome.sidePanel.open() must be called synchronously within the
// user-gesture callback. Any `await` before it causes Chrome to consider the
// gesture expired and throws "may only be called in response to a user gesture".
//
// Fix: open the panel first (no awaits), then do async storage work.

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId !== 'scope-lookup') return;

  const query = info.selectionText?.trim();
  if (!query || !tab?.id) return;

  // ① Open the panel immediately — still inside the gesture context.
  chrome.sidePanel.open({ tabId: tab.id });

  // ② Async: resolve source preference and write lookup data.
  //    The sidepanel picks this up via chrome.storage.onChanged.
  chrome.storage.sync.get({ preferredSource: 'devdocs' }, ({ preferredSource }) => {
    const source = SOURCES[preferredSource] ?? SOURCES.devdocs;

    chrome.storage.session.set({
      scopeLookup: {
        query,
        sourceKey: preferredSource,
        url: source.buildUrl(query),
        supportsEmbed: source.supportsEmbed,
        ts: Date.now(), // ensures onChanged fires even for the same query
      },
    });
  });
});
