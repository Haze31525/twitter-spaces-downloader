# Twitter Spaces Audio Downloader

A Chrome extension to download audio from Twitter Spaces in AAC format.

## Features

- Download audio from live or recorded Twitter Spaces
- Automatic m3u8 URL extraction
- Progress tracking during download
- Native AAC format (no conversion needed)
- Simple, intuitive interface

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" in the top right
4. Click "Load unpacked"
5. Select the `twitter-spaces-downloader` folder

## Usage

1. Navigate to a Twitter Space on x.com or twitter.com
2. Copy the Space URL from your browser's address bar
   - Format: `https://x.com/i/spaces/[SPACE_ID]`
3. Click the extension icon in your Chrome toolbar
4. Paste the Space URL into the input field
5. Click "Download Audio"
6. Wait for the download to complete
7. The AAC file will be saved to your Downloads folder

## How It Works

1. **URL Input**: User provides a Twitter Space URL
2. **Temporary Tab**: Extension creates a hidden tab to load the Space
3. **M3U8 Extraction**: Content script intercepts network requests to find the m3u8 playlist URL
4. **Segment Download**: Background script downloads all audio segments from the HLS playlist
5. **Merging**: Segments are merged into a single audio file
6. **Save**: Final AAC file is saved to Downloads folder

## Technical Details

- **Manifest Version**: 3
- **Audio Format**: AAC (native Twitter Spaces format)
- **Permissions Required**:
  - `storage`: Save user preferences
  - `downloads`: Save audio files
  - `tabs`: Create temporary tabs for m3u8 extraction
  - `host_permissions`: Access Twitter/X domains and Periscope CDN

## File Structure

```
twitter-spaces-downloader/
├── manifest.json           # Extension configuration
├── background.js          # Service worker (download orchestration)
├── content.js            # Content script (m3u8 interception)
├── popup/
│   ├── popup.html        # Extension popup UI
│   ├── popup.js          # Popup logic
│   └── popup.css         # Popup styles
├── utils/
│   ├── m3u8-parser.js    # HLS playlist parser
│   └── url-validator.js  # URL validation utilities
└── icons/               # Extension icons
```

## Troubleshooting

### "Timeout waiting for m3u8 URL"
- The Space may be private or already ended
- Try refreshing the Space page and copying the URL again
- Ensure you have access to view the Space

### "Failed to download segment"
- Network connection issue
- Space may have been deleted
- Try downloading again

### Extension doesn't appear
- Make sure Developer mode is enabled in `chrome://extensions/`
- Check that the extension is loaded and enabled
- Try reloading the extension

## Privacy

This extension:
- Does not collect any personal data
- Does not send data to external servers
- Only accesses Twitter/X pages when downloading Spaces
- Stores only the last used Space URL locally

## License

MIT License - feel free to use and modify as needed.

## Credits

Built using concepts from various HLS downloading techniques and Twitter Spaces reverse engineering.
