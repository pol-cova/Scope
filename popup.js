// popup.js — Scope Extension Settings Popup

const SOURCES = [
  {
    key:          'devdocs',
    name:         'DevDocs',
    desc:         '100+ doc sets — JS, CSS, React, Python…',
    supportsEmbed: true,
  },
  {
    key:          'mdn',
    name:         'MDN Web Docs',
    desc:         'The canonical web platform reference',
    supportsEmbed: false,
  },
  {
    key:          'caniuse',
    name:         'Can I Use',
    desc:         'Browser compatibility for CSS & HTML',
    supportsEmbed: false,
  },
  {
    key:          'python',
    name:         'Python Docs',
    desc:         'Official Python 3 documentation',
    supportsEmbed: true,
  },
  {
    key:          'cppreference',
    name:         'cppreference',
    desc:         'C and C++ standard library reference',
    supportsEmbed: false,
  },
];

// ─── Build source cards ───────────────────────────────────────────────────────

function buildSourceList(currentKey) {
  const list = document.getElementById('source-list');
  list.innerHTML = '';

  SOURCES.forEach((src) => {
    const card = document.createElement('label');
    card.className = 'source-card' + (src.key === currentKey ? ' selected' : '');

    const radio = document.createElement('input');
    radio.type  = 'radio';
    radio.name  = 'source';
    radio.value = src.key;
    radio.checked = src.key === currentKey;

    const info = document.createElement('div');
    info.className = 'source-info';
    info.innerHTML = `
      <div class="source-name">${src.name}</div>
      <div class="source-desc">${src.desc}</div>
    `;

    const badge = document.createElement('span');
    badge.className = src.supportsEmbed
      ? 'source-badge badge-embed'
      : 'source-badge badge-tab';
    badge.textContent = src.supportsEmbed ? 'inline' : 'tab';

    card.appendChild(radio);
    card.appendChild(info);
    card.appendChild(badge);

    // Save on change
    radio.addEventListener('change', async () => {
      await chrome.storage.sync.set({ preferredSource: src.key });

      // Update card highlight states
      list.querySelectorAll('.source-card').forEach((c) => c.classList.remove('selected'));
      card.classList.add('selected');

      showSaved();
    });

    list.appendChild(card);
  });
}

// ─── Save confirmation flash ──────────────────────────────────────────────────

let saveTimer;
function showSaved() {
  const el = document.getElementById('save-status');
  el.classList.add('visible');
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => el.classList.remove('visible'), 1800);
}

// ─── Init ─────────────────────────────────────────────────────────────────────

async function init() {
  const { preferredSource = 'devdocs' } = await chrome.storage.sync.get('preferredSource');
  buildSourceList(preferredSource);
}

init();
