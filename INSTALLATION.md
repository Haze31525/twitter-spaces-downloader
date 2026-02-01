# Installation Guide

## Prerequisites

- Google Chrome browser (version 88 or later)
- Basic understanding of Chrome extensions

## Step-by-Step Installation

### 1. Generate Icons (Optional but Recommended)

Before loading the extension, you should generate the required icon files:

1. Navigate to the `icons` folder
2. Open `create-icons.html` in your Chrome browser
3. Three PNG files will automatically download
4. Move the downloaded files (icon16.png, icon48.png, icon128.png) to the `icons` folder

**Alternative**: Use any image files renamed as icon16.png, icon48.png, and icon128.png as temporary placeholders.

### 2. Load the Extension

1. Open Google Chrome
2. Navigate to `chrome://extensions/`
3. Enable "Developer mode" using the toggle in the top-right corner
4. Click the "Load unpacked" button
5. Browse to and select the `twitter-spaces-downloader` folder
6. The extension should now appear in your extensions list

### 3. Verify Installation

1. Check that the extension appears in your Chrome toolbar
   - You may need to click the puzzle icon to pin it
2. Click the extension icon to open the popup
3. You should see the input field and "Download Audio" button

## First Use

### Test with a Sample Space

1. Find a Twitter Space:
   - Go to https://x.com or https://twitter.com
   - Search for an active or recorded Space
   - Or use a direct Space URL if you have one

2. Copy the Space URL:
   - It should look like: `https://x.com/i/spaces/1234567890...`

3. Use the Extension:
   - Click the extension icon
   - Paste the Space URL
   - Click "Download Audio"
   - Wait for the download to complete

4. Check your Downloads folder:
   - The AAC file should be saved there
   - Filename format: `twitter-space-[SPACE_ID]-[TIMESTAMP].aac`

## Troubleshooting Installation

### Extension Won't Load

- **Error: "Manifest file is missing or unreadable"**
  - Make sure you selected the correct folder containing manifest.json
  - Check that manifest.json is valid JSON (no syntax errors)

- **Error: "Icons not found"**
  - Generate the icon files using `icons/create-icons.html`
  - Or use placeholder images temporarily

### Extension Loads but Doesn't Work

1. Check the console for errors:
   - Right-click the extension icon → "Inspect popup"
   - Check for JavaScript errors in the console

2. Verify permissions:
   - Go to `chrome://extensions/`
   - Click "Details" on the extension
   - Make sure all permissions are granted

3. Check background service worker:
   - Go to `chrome://extensions/`
   - Click "Details" on the extension
   - Click "Inspect views: service worker"
   - Check for errors in the console

## Updating the Extension

After making any changes to the extension files:

1. Go to `chrome://extensions/`
2. Find "Twitter Spaces Audio Downloader"
3. Click the refresh icon (🔄)
4. Test the changes

## Uninstalling

1. Go to `chrome://extensions/`
2. Find "Twitter Spaces Audio Downloader"
3. Click "Remove"
4. Confirm the removal

## Next Steps

Once installed, see the main [README.md](README.md) for usage instructions and troubleshooting tips.
