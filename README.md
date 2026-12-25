# TV Remote

<p align="center">
  <img src="docs/screenshot.png" width="200" alt="TV Remote screenshot">
  <img src="docs/screenshot-drawer.png" width="200" alt="TV Remote with app drawer open">
</p>

A Samsung smart TV remote control for Windows, built with Electron: a frameless, transparent,
draggable overlay that talks directly to the TV over your local network.

## Features

- WebSocket remote control (Samsung Tizen API, port 8002)
- Auto-discovery of Samsung TVs on the local network via SSDP (`ssdp:all`, SERVER-header filtered)
- App launcher backed by a database of 4 320 apps across 18 regions
- Region auto-detection from the TV's country code; manual override in settings
- Searchable app catalog: type to filter or browse all region apps; icons from curated catalog where available
- Pinned apps row for quick launch (first 3 apps)
- Slide-out app drawer with drag-to-reorder; app manager dialog with sync, reset to defaults, per-app ID override
- YouTube deep-link: shift-click the YouTube button to play a specific video by URL or ID
- Numpad panel (toggleable)
- **Type on TV** (Aa button): live-keys or send-whole-text entry, plus a trackpad to move/click the TV cursor
- Media-key shortcuts (play/pause, volume, mute) registered as global shortcuts
- Volume, channel, navigation, colour buttons, source, guide, captions, info, exit

## Requirements

- Windows 10/11 x64
- A Samsung Tizen TV (2016+) on the same local network
- The TV must have **Network → Expert Settings → IP Remote** (or similar) enabled
- First connection: accept the pairing prompt on the TV

## Installation

Download the latest release from the [Releases](../../releases) page:

| File | What it is |
|---|---|
| `TV Remote Setup x.x.x.exe` | NSIS installer — installs per-user, creates Start Menu + desktop shortcuts |
| `TV Remote x.x.x.exe` | Portable — runs directly, no install needed |

### First-run certificate setup

The TV uses a self-signed HTTPS certificate. The app bypasses certificate verification
automatically, but the underlying Electron session needs to trust the TV at least once.
If the status dot stays red after setting the IP:

1. Right-click the remote → **Accept TV Certificate**
2. A browser tab opens to `https://<tv-ip>:8002` — click through the cert warning
3. Close the tab; reconnect (right-click → **Reconnect**)

## Building from source

```bash
git clone https://github.com/kiforsbe/tvremote.git
cd tvremote
npm install
npm start          # run in development
npm run dist       # build installer + portable into dist/
```

### Tests

```bash
npm test               # unit tests (Jest)
npm run test:e2e       # Playwright layout tests (loads app/index.html in Chromium)
```

### Icon generation

`build/icon.ico` is drawn by a script using Jimp:

```bash
npm run icons
```

## How it works

### TV connection

Samsung Tizen TVs expose a WebSocket endpoint at `wss://<ip>:8002/api/v2/channels/samsung.remote.control`.
The app connects, authenticates (the TV shows a pairing prompt the first time), stores the token, and sends
JSON-encoded remote-key commands.

### TV discovery

On opening settings, the app sends an SSDP `M-SEARCH * HTTP/1.1` with `ST: ssdp:all` and listens for
responses whose `SERVER` header contains `Samsung`. Discovered IPs are resolved to friendly names by
fetching the UPnP device description from the `LOCATION` URL.

### App launcher

`catalog.js` defines a curated set of ~50 apps with icons, regional availability, and verified app IDs.
`samsung-apps-db.json` contains the full Samsung Store database (4 320 apps, 18 regions) used for
search and discovery. The app manager lets you search, add, remove, and reorder apps; it also probes
the TV directly (`POST /api/v2/applications/<id>`) to confirm which apps are actually installed.

## Project layout

```
main.js                   Electron main process: window, IPC, TV REST calls, discovery
preload.js                Context bridge for main window
dialog-preload.js         Context bridge for IP-settings dialog
app-manager-preload.js    Context bridge for app manager dialog
ip-dialog.html            TV IP / discovery dialog
text-dialog.html          "Type on TV" window: live keys, text entry, trackpad
text-dialog-preload.js    Context bridge for the Type on TV window
app/
  index.html              Remote UI
  remote.js               Remote UI logic
  app-manager.html        App manager dialog
  catalog.js              Curated app catalog (~50 apps with icons and region data)
samsung-apps-db.json      Full Samsung app database (4 320 apps, 18 regions)
scripts/
  generate-icons.js       Generates build/icon.ico
  release.js              Version bump + changelog roll + tag (npm run release)
  test-discovery.js       SSDP discovery probe (development utility)
tests/
  unit/                   Jest unit tests
  e2e/                    Playwright layout tests
```

## Development

See [DEVELOPMENT.md](DEVELOPMENT.md) for running, testing, releases and packaging, and
[CHANGELOG.md](CHANGELOG.md) for what changed in each version.

## License

MIT — see [LICENSE](LICENSE).
