# 📡 Torrent to RDT Client

A browser extension that scrapes info hashes from torrent sites and sends them directly to your self-hosted [RDT Client](https://github.com/rogerfar/rdt-client) instance. One click, downloads straight to your server.

Works on **AudioBookBay**, **The Pirate Bay**, and any torrent site that displays an info hash on the page.

## How It Works

1. Browse a torrent site as normal
2. The extension detects the info hash on the page and shows a banner at the top
3. A **Real-Debrid cache check** runs automatically -- a green tag means instant download, a red tag means it may be slow or fail
4. Click **"Send to RDT Client"** -- the magnet is sent to your RDT Client server
5. RDT Client routes it through Real-Debrid and downloads to your server

## Features

- **Auto-detects torrent pages** -- if a page has an info hash, the extension activates
- **RD cache check on page load** -- know before you click whether it will download instantly
- **Category detection** -- auto-detects music vs video content for RDT Client category routing
- **AudioBookBay support** -- audiobooks automatically get the `audiobooks` category
- **Magnet link tools** -- copy the magnet to clipboard or open it in a local torrent client
- **Works on any torrent site** -- not limited to specific sites
- **Self-hosted** -- connects to your own RDT Client instance, not a third-party service

## Prerequisites

- A self-hosted [RDT Client](https://github.com/rogerfar/rdt-client) instance
- A [Real-Debrid](https://real-debrid.com/) premium account
- Your RD API key from [real-debrid.com/apitoken](https://real-debrid.com/apitoken) (optional, for cache checking)

## Installation

### Chrome / Edge / Opera

1. Download or clone this repository
2. Open `chrome://extensions` (Chrome), `edge://extensions` (Edge), or `opera://extensions` (Opera)
3. Enable **Developer mode** (toggle in top-right)
4. Click **Load unpacked**
5. Select the `chrome/` folder

### Firefox

1. Download or clone this repository
2. Open `about:debugging#/runtime/this-firefox`
3. Click **Load Temporary Add-on**
4. Select any file inside the `firefox/` folder

## Setup

1. Right-click the extension icon -> **Options**
2. Enter your **RDT Client server URL** (e.g. `https://rdt.example.com` or `http://192.168.1.111:6500`)
3. Enter your **RDT Client username and password**
4. Optionally enter your **Real-Debrid API key** for cache checking
5. Click **Save & Test**

## Cache Check

The extension checks whether a torrent is cached on Real-Debrid before you send it. This prevents adding torrents that will sit at 0% forever.

- **Green tag** -- cached, will download instantly
- **Red tag** -- not cached, may be slow or fail entirely
- **Yellow tag** -- no RD API key configured, cache status unknown

The cache check requires your RD API key in the extension settings. It's optional -- the extension works without it, you just won't see the cache status.

## Project Structure

```
torrent-to-rdtclient/
├── chrome/             # Chrome/Edge/Opera (Manifest V3)
│   ├── manifest.json
│   ├── background.js   # RDT Client API + RD cache check
│   ├── content.js      # AudioBookBay detection
│   ├── content-tpb.js  # Generic torrent site detection
│   ├── content.css     # Banner styling
│   ├── options.html    # Settings page
│   ├── options.js
│   └── icons/
├── firefox/            # Firefox (Manifest V2)
│   └── (same files)
├── LICENSE
└── README.md
```

## Privacy

This extension runs entirely in your browser. Your credentials are stored in your browser's sync storage and are only sent to your own RDT Client server and optionally to `api.real-debrid.com` for cache checks. No analytics, no tracking, no third-party services.

## License

MIT

## Author

[ArrCee76](https://github.com/ArrCee76)
