// sidepanel.js — Scope Extension Side Panel
// Reads lookup data from session storage and renders the appropriate view.

// ─── Sources (mirrors background.js) ────────────────────────────────────────
// Duplicated here because MV3 service workers and extension pages
// can't share a module without a bundler.

const SOURCES = {
  devdocs: {
    name: 'DevDocs',
    buildUrl: (q) => `https://devdocs.io/#q=${encodeURIComponent(q)}`,
    supportsEmbed: true,
  },
  mdn: {
    name: 'MDN',
    buildUrl: (q) => `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(q)}`,
    supportsEmbed: false,
  },
  caniuse: {
    name: 'Can I Use',
    buildUrl: (q) => `https://caniuse.com/?search=${encodeURIComponent(q)}`,
    supportsEmbed: false,
  },
  python: {
    name: 'Python Docs',
    buildUrl: (q) => `https://docs.python.org/3/search.html?q=${encodeURIComponent(q)}`,
    supportsEmbed: true,
  },
  cppreference: {
    name: 'cppreference',
    buildUrl: (q) => `https://en.cppreference.com/mwiki/index.php?title=Special%3ASearch&search=${encodeURIComponent(q)}`,
    supportsEmbed: false,
  },
};

// ─── State ───────────────────────────────────────────────────────────────────

let currentLookup = null;

// ─── DOM refs ────────────────────────────────────────────────────────────────

const $ = (id) => document.getElementById(id);

const els = {
  queryBar:          $('query-bar'),
  queryText:         $('query-text'),
  sourceSelect:      $('source-select'),
  openTabBtn:        $('open-tab-btn'),
  idleContainer:     $('idle-container'),
  frameContainer:    $('frame-container'),
  docsFrame:         $('docs-frame'),
  noEmbedContainer:  $('no-embed-container'),
  noEmbedSourceName: $('no-embed-source-name'),
  noEmbedLinkSource: $('no-embed-link-source'),
  noEmbedQuery:      $('no-embed-query'),
  noEmbedLink:       $('no-embed-link'),
};

// ─── Render helpers ──────────────────────────────────────────────────────────

function setVisible(el, show) {
  el.classList.toggle('hidden', !show);
}

function renderIdle() {
  currentLookup = null;
  setVisible(els.queryBar,         false);
  setVisible(els.idleContainer,    true);
  setVisible(els.frameContainer,   false);
  setVisible(els.noEmbedContainer, false);
}

function renderLookup(lookup) {
  currentLookup = lookup;
  const source = SOURCES[lookup.sourceKey] ?? SOURCES.devdocs;

  // Query bar
  setVisible(els.queryBar, true);
  els.queryText.textContent = lookup.query;

  // Source selector
  els.sourceSelect.value = lookup.sourceKey;

  // Hide idle
  setVisible(els.idleContainer, false);

  if (lookup.supportsEmbed) {
    // ── Embedded view ────────────────────────────────────────────
    setVisible(els.frameContainer,   true);
    setVisible(els.noEmbedContainer, false);
    els.docsFrame.src = lookup.url;
  } else {
    // ── No-embed fallback ────────────────────────────────────────
    setVisible(els.frameContainer,   false);
    setVisible(els.noEmbedContainer, true);
    els.noEmbedSourceName.textContent = source.name;
    els.noEmbedLinkSource.textContent = source.name;
    els.noEmbedQuery.textContent      = lookup.query;
    els.noEmbedLink.href              = lookup.url;
  }
}

// ─── Open-in-tab button ──────────────────────────────────────────────────────

els.openTabBtn.addEventListener('click', () => {
  if (!currentLookup) return;
  chrome.tabs.create({ url: currentLookup.url });
});

els.noEmbedLink.addEventListener('click', (e) => {
  e.preventDefault();
  if (!currentLookup) return;
  chrome.tabs.create({ url: currentLookup.url });
});

// ─── Source selector ─────────────────────────────────────────────────────────
// Changing the source re-searches the current query with the new source,
// and persists the preference for future lookups.

els.sourceSelect.addEventListener('change', async (e) => {
  const newSourceKey = e.target.value;
  await chrome.storage.sync.set({ preferredSource: newSourceKey });

  if (!currentLookup) return;

  const source = SOURCES[newSourceKey] ?? SOURCES.devdocs;
  const updatedLookup = {
    ...currentLookup,
    sourceKey:    newSourceKey,
    url:          source.buildUrl(currentLookup.query),
    supportsEmbed: source.supportsEmbed,
  };

  // Also update session storage so background.js stays in sync
  await chrome.storage.session.set({ scopeLookup: updatedLookup });
  renderLookup(updatedLookup);
});

// ─── Live update from background.js ─────────────────────────────────────────
// When the user right-clicks a new selection, background.js writes to
// chrome.storage.session. We pick it up here and re-render.

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'session' && changes.scopeLookup?.newValue) {
    renderLookup(changes.scopeLookup.newValue);
  }
});

// ─── Init ────────────────────────────────────────────────────────────────────

async function init() {
  // Restore saved source preference into the selector
  const { preferredSource = 'devdocs' } = await chrome.storage.sync.get('preferredSource');
  els.sourceSelect.value = preferredSource;

  // Restore any existing lookup from this session
  // (e.g. user closed and reopened the panel)
  const { scopeLookup } = await chrome.storage.session.get('scopeLookup');
  if (scopeLookup) {
    renderLookup(scopeLookup);
  } else {
    renderIdle();
  }
}

init();
