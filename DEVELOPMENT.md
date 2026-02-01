# Development Guide

## Architecture Overview

The extension uses a Manifest V3 architecture with three main components:

1. **Popup** (popup/): User interface
2. **Content Script** (content.js): Intercepts network requests on Twitter/X pages
3. **Background Service Worker** (background.js): Orchestrates downloads

## Component Details

### Popup (popup/)

**Files**: popup.html, popup.js, popup.css

**Responsibilities**:
- Display user interface
- Validate Space URLs
- Show download progress
- Handle user interactions

**Key Functions**:
- `validateSpaceUrl()`: Validates URL format
- `startDownload()`: Initiates download via background message
- `handleProgressUpdate()`: Updates UI with download progress

### Content Script (content.js)

**Injected into**: All Twitter/X pages

**Responsibilities**:
- Intercept XHR/Fetch requests for .m3u8 files
- Monitor Performance API for network requests
- Send m3u8 URL to background script

**Key Techniques**:
- XHR prototype patching
- Fetch API interception
- PerformanceObserver for resource monitoring

**Message Sent**:
```javascript
{
  type: 'M3U8_FOUND',
  url: 'https://...'
}
```

### Background Service Worker (background.js)

**Responsibilities**:
- Create temporary tabs for m3u8 extraction
- Download and parse m3u8 playlists
- Download audio segments
- Merge segments into single file
- Save final audio file

**Key Functions**:
- `handleDownloadRequest()`: Main orchestration
- `waitForM3u8()`: Promise-based m3u8 URL waiting
- `downloadSegments()`: Sequential segment downloading with retry
- `mergeSegments()`: Efficient binary data merging
- `saveAsAudioFile()`: Chrome downloads API usage

**Message Handling**:
- Listens for `START_DOWNLOAD` from popup
- Listens for `M3U8_FOUND` from content script
- Sends `DOWNLOAD_PROGRESS` updates to popup

## Data Flow

```
User Input URL
    ↓
Popup validates URL
    ↓
Popup sends START_DOWNLOAD to Background
    ↓
Background creates temporary tab
    ↓
Content Script intercepts m3u8 request
    ↓
Content Script sends M3U8_FOUND to Background
    ↓
Background closes temporary tab
    ↓
Background downloads m3u8 playlist
    ↓
Background parses segment URLs
    ↓
Background downloads segments (with progress updates)
    ↓
Background merges segments
    ↓
Background saves AAC file
    ↓
Popup shows success
```

## Key Technical Decisions

### Why Temporary Hidden Tab?

**Alternative considered**: Offscreen Document API

**Chosen approach**: Temporary hidden tab

**Reasons**:
- Simpler implementation
- Reuses proven m3u8 interception code
- Better compatibility across Chrome versions
- Easier to debug

### Why Sequential Segment Downloads?

**Alternative considered**: Parallel downloads

**Chosen approach**: Sequential with retry

**Reasons**:
- Prevents memory overflow on long Spaces
- Respects CDN rate limits
- Simpler error handling
- More predictable progress tracking

### Why AAC Format?

**Native format**: Twitter Spaces uses AAC

**Benefits**:
- No conversion needed
- Smaller file size
- Better quality preservation
- Faster download completion

## Adding New Features

### Example: Add Manual m3u8 Input

1. **Update popup.html**: Add new input field for m3u8 URL
2. **Update popup.js**: Add validation for m3u8 URL
3. **Update background.js**: Skip tab creation if m3u8 provided
4. **Test**: Verify direct m3u8 download works

### Example: Add Download History

1. **Update manifest.json**: Ensure storage permission exists
2. **Update background.js**: Save download records to chrome.storage
3. **Update popup.html**: Add history section
4. **Update popup.js**: Display and clear history
5. **Test**: Verify persistence across sessions

## Debugging Tips

### Enable Verbose Logging

All components use console.log with prefixes:
- `[Popup]`: Popup script logs
- `[Background]`: Background service worker logs
- `[Spaces Downloader]`: Content script logs

### Check Service Worker

Service workers can be tricky. To debug:

1. Go to `chrome://extensions/`
2. Find your extension
3. Click "Inspect views: service worker"
4. Check console for errors
5. If service worker is inactive, click the link to wake it

### Inspect Content Script

1. Navigate to a Twitter Space page
2. Open DevTools (F12)
3. Go to Console tab
4. Check for content script logs
5. Verify m3u8 interception is working

### Test m3u8 Extraction

```javascript
// Run in Space page console
performance.getEntriesByType('resource')
  .filter(e => e.name.includes('.m3u8'))
  .forEach(e => console.log(e.name));
```

## Common Issues

### Service Worker Not Starting

**Symptom**: No response when clicking Download button

**Solution**:
- Reload extension in `chrome://extensions/`
- Check for syntax errors in background.js
- Verify manifest.json is valid

### m3u8 Not Found

**Symptom**: Timeout error after 60 seconds

**Possible causes**:
- Space is private
- Space has ended and is deleted
- Content script not injected
- Network requests blocked by CSP

**Debug**:
- Check if m3u8 appears in Network tab manually
- Verify content script is loaded
- Check browser console for CSP violations

### Download Fails Mid-Progress

**Symptom**: Error on specific segment number

**Possible causes**:
- Network timeout
- Segment deleted
- CDN rate limiting

**Solution**:
- Retry mechanism already implemented (3 retries)
- Increase retry delay if needed
- Add exponential backoff

## Performance Optimization

### Current Approach

- Sequential downloads prevent memory overflow
- Retry logic handles transient failures
- Progress updates every segment

### Potential Improvements

1. **Chunked merging**: Merge segments in batches instead of all at once
2. **Parallel download**: Download 3-5 segments in parallel
3. **Stream processing**: Use streams API for large files
4. **Caching**: Cache downloaded segments temporarily

## Code Style

- Use async/await for asynchronous operations
- Prefer const over let
- Use descriptive variable names
- Add comments for complex logic
- Keep functions focused and small

## Testing Strategy

See [TESTING.md](TESTING.md) for comprehensive testing checklist.

**Quick smoke test**:
1. Load extension
2. Find any Space URL
3. Download it
4. Verify AAC file plays

## Release Checklist

- [ ] All tests pass (see TESTING.md)
- [ ] No console errors
- [ ] Icons generated
- [ ] README updated
- [ ] Version bumped in manifest.json
- [ ] CHANGELOG updated
- [ ] Tested on fresh Chrome profile

## Contributing

When making changes:

1. Create a feature branch
2. Make changes
3. Test thoroughly
4. Update documentation
5. Submit pull request

## Resources

- [Chrome Extensions Docs](https://developer.chrome.com/docs/extensions/)
- [Manifest V3 Migration Guide](https://developer.chrome.com/docs/extensions/mv3/intro/)
- [HLS Specification](https://datatracker.ietf.org/doc/html/rfc8216)
- [Chrome Downloads API](https://developer.chrome.com/docs/extensions/reference/downloads/)
