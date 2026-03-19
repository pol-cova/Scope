<div align="center">
  <img src="icons/icon128.png" width="96" alt="Scope icon" />
  <h1>Scope</h1>
  <p>Highlight any text → right-click → instant docs in your sidebar.<br/>No new tab. No context switch.</p>

  <p>
    <img src="https://img.shields.io/badge/Manifest-V3-58a6ff?style=flat-square" alt="Manifest V3" />
    <img src="https://img.shields.io/badge/Chrome-114%2B-34a853?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome 114+" />
    <img src="https://img.shields.io/badge/license-MIT-8b949e?style=flat-square" alt="MIT license" />
  </p>
</div>

---

## The problem

Every documentation lookup is 5 steps:

```
Select text → Copy → Open new tab → Paste into search → Lose your place
```

You do this ~30 times a day. **Scope collapses it to 2: highlight → right-click.**

## Supported sources

| Source | Mode | Covers |
|---|---|---|
| [DevDocs](https://devdocs.io) | Inline (default) | JS, CSS, React, Node, Go, Ruby, and more |
| [Python Docs](https://docs.python.org/3) | Inline | Python 3 standard library |
| [MDN Web Docs](https://developer.mozilla.org) | New tab | HTML, CSS, Web APIs |
| [Can I Use](https://caniuse.com) | New tab | Browser compatibility |
| [cppreference](https://en.cppreference.com) | New tab | C and C++ standard library |

Switch source at any time from the sidebar dropdown or toolbar popup — preference is saved per-device.

## Install

1. Clone or [download this repo](https://github.com/pol-cova/Scope/archive/refs/heads/main.zip)
2. Open `chrome://extensions`
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked** → select the `Scope` folder

> Requires Chrome 114+ for the `chrome.sidePanel` API.

## How it works

`chrome.sidePanel.open()` must be called synchronously inside the user-gesture callback — any `await` before it causes Chrome to throw `"may only be called in response to a user gesture"`:

```js
chrome.contextMenus.onClicked.addListener((info, tab) => {
  chrome.sidePanel.open({ tabId: tab.id }); // sync — no awaits before this

  chrome.storage.sync.get({ preferredSource: 'devdocs' }, ({ preferredSource }) => {
    chrome.storage.session.set({ scopeLookup: { ... } });
  });
});
```

The sidepanel picks up the data via `chrome.storage.onChanged` and renders instantly.

## License

[MIT](LICENSE)
