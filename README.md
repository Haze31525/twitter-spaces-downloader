# Twitter Spaces Audio Downloader

A Manifest V3 Chrome extension that saves unencrypted packed AAC segments from a Twitter/X Space's media playlist.

## Installation

1. Clone or download this repository.
2. Open `chrome://extensions/` and enable Developer mode.
3. Click **Load unpacked** and select this directory.

The extension runs directly from the source files. Node, npm and Python are not required to load it.

## Usage

1. Copy a Space URL such as `https://x.com/i/spaces/SPACE_ID`.
2. Open the extension popup, paste the URL and select **Download Audio**.
3. The extension creates an inactive temporary tab, authorizes that tab to detect the playlist and start Space playback, then closes it.
4. Audio segments are downloaded in playlist order and handed to Chrome Downloads as an AAC file. Complete the save dialog and check the final status in Chrome Downloads.

Ordinary X tabs are not authorized to autoplay. Access to the Space must already be available in the browser.

## Supported input and limits

- Media playlists containing complete, unencrypted AAC segments with ADTS framing, optionally preceded by ID3 metadata.
- Relative, root-relative and absolute HTTPS segment URLs.
- A live playlist supplies only the segment window available at the time of download. This extension does not continuously record a live Space.
- Master playlists, encrypted streams, byte-range HLS and fragmented MP4 are rejected explicitly. MPEG-TS, MP3 and other containers are not converted.
- Audio is assembled in memory and encoded as a data URL. Large Spaces can exceed browser memory or download-URL limits.
- Download state is not persisted across worker/browser restarts. Reopening the popup does not restore progress; the extension badge continues to show background updates.
- Current X markup and resource URLs can change. Local automated tests use synthetic adapters and do not replace a check against an accessible Space in Chrome.

## Development

Use Node 22 or later:

```sh
npm ci
npm run check
```

`npm run check` runs strict JSDoc/TypeScript checking, Prettier and Node's built-in test runner. `npm run format` applies formatting. No build output is generated or shipped.

```text
background.js             Chrome message routing and dependency composition
content.js                Authorized playlist observation and playback
popup/popup.js            Download state and Chrome messaging
popup/view.js             Popup DOM rendering
services/capture-registry.js  Temporary-tab authorization and waiter lifecycle
services/download-controller.js  Download orchestration
services/download.js      HTTP fetching, retries and playlist processing
services/audio.js         AAC detection, byte merging and file encoding
services/progress.js      Badge and popup progress delivery
utils/                    Shared URL, HLS, message and error utilities
tests/                    Offline unit and entrypoint regression tests
```

To regenerate the already committed icons, install the optional Python dependency `Pillow` in a virtual environment and run `python generate_icons.py`. Importing the generator has no installation or file-writing side effects.

See [REFACTOR.md](REFACTOR.md) for the module boundaries, deliberate behavior fixes and verification limits.

## Permissions and privacy

- `storage` saves the last used Space URL locally.
- `tabs` creates and closes the temporary capture tab.
- `downloads` hands the assembled file to Chrome's download manager.
- Host permissions cover Twitter/X pages and the Periscope CDN.

The extension makes requests to the Space page and its media CDN. It does not add an analytics service or upload downloaded audio elsewhere.

## Troubleshooting

**Playlist timeout:** verify that the Space is accessible in your browser. A private or unavailable Space, changed X playback controls, or an undetected playlist request can prevent capture.

**Unsupported playlist or audio:** the detected stream is outside the formats listed above. The extension stops instead of creating a misleading AAC file.

**Failed segment or save:** inspect the reported HTTP/browser error, check network access and retry. An accepted Chrome download can still be cancelled or fail later in the download manager.

## License

MIT License - feel free to use and modify as needed.
