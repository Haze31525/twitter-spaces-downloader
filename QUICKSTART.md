# Quick Start Guide

Get the Twitter Spaces Audio Downloader running in 5 minutes!

## Step 1: Generate Icons (2 minutes)

1. Open `icons/create-icons.html` in Chrome
2. Three PNG files will download automatically
3. Move them to the `icons` folder

**Shortcut**: If you're in a hurry, just copy any three PNG images and rename them to icon16.png, icon48.png, and icon128.png in the icons folder.

## Step 2: Load Extension (1 minute)

1. Open Chrome
2. Go to `chrome://extensions/`
3. Enable "Developer mode" (top-right toggle)
4. Click "Load unpacked"
5. Select the `twitter-spaces-downloader` folder

## Step 3: Test (2 minutes)

### Find a Test Space

Option A: Use an active Space
- Go to https://x.com
- Search for "spaces" or look for live audio events
- Copy the URL

Option B: Use a recorded Space
- Look for Spaces in your Twitter timeline
- Or search Twitter for recent Spaces
- Copy the URL (format: `https://x.com/i/spaces/...`)

### Download It

1. Click the extension icon in your toolbar
2. Paste the Space URL
3. Click "Download Audio"
4. Wait for progress to complete
5. Check your Downloads folder

### Verify

- [ ] AAC file downloaded
- [ ] File opens in media player
- [ ] Audio plays correctly
- [ ] No errors in the process

---

## Troubleshooting Quick Fixes

### "Invalid Space URL"
- Make sure URL starts with `https://x.com/i/spaces/` or `https://twitter.com/i/spaces/`
- Don't include extra parameters after the Space ID

### "Timeout waiting for m3u8 URL"
- Space might be private or deleted
- Try a different Space
- Check if you can view the Space in your browser normally

### Extension icon doesn't appear
- Pin it: Click the puzzle icon in Chrome toolbar → Find "Twitter Spaces Audio Downloader" → Click pin icon

### Download never starts
- Right-click extension icon → "Inspect popup"
- Check console for errors
- Go to `chrome://extensions/` → Find extension → Click "Inspect views: service worker"
- Check for errors

---

## What to Expect

### Normal Download Process:
1. "Creating temporary tab..." (5-10 seconds)
2. "M3U8 URL found..." (instant)
3. "Downloading segments..." (varies by Space length)
4. "Merging audio..." (5-15 seconds)
5. "Download complete!"

### Typical Times:
- 10-minute Space: ~1-2 minutes
- 30-minute Space: ~3-5 minutes
- 2-hour Space: ~15-20 minutes

### File Details:
- **Format**: AAC (native Twitter Spaces format)
- **Size**: ~1MB per minute of audio
- **Location**: Chrome Downloads folder
- **Name**: `twitter-space-[ID]-[timestamp].aac`

---

## Quick Reference

### Valid URL Formats:
```
✓ https://x.com/i/spaces/1234567890
✓ https://twitter.com/i/spaces/1234567890
✗ https://x.com/username
✗ https://x.com/i/spaces/ (no ID)
```

### File Locations:
- **Downloads**: Check Chrome Downloads folder (usually `~/Downloads`)
- **Logs**: Right-click extension → Inspect → Console

### Need More Help?
- See [README.md](README.md) for detailed documentation
- See [INSTALLATION.md](INSTALLATION.md) for installation help
- See [TESTING.md](TESTING.md) for comprehensive testing
- See [DEVELOPMENT.md](DEVELOPMENT.md) for technical details

---

## Success! What's Next?

Once you've successfully downloaded a Space:

1. **Test Different Lengths**: Try short, medium, and long Spaces
2. **Check Quality**: Verify audio quality is acceptable
3. **Share Feedback**: Note any issues or improvements
4. **Read Full Docs**: Explore advanced features and troubleshooting

---

**Happy Downloading! 🎵**
