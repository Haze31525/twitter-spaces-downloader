# Testing Checklist

## Pre-Testing Setup

- [ ] Extension loaded in Chrome (`chrome://extensions/`)
- [ ] Developer mode enabled
- [ ] Icons generated and placed in `icons` folder
- [ ] Extension icon visible in toolbar

## Basic Functionality Tests

### 1. URL Validation

- [ ] Empty URL shows error message
- [ ] Invalid URL format shows error: `example.com`
- [ ] Invalid Space URL shows error: `https://x.com/username`
- [ ] Valid Space URL accepted: `https://x.com/i/spaces/1234567890`
- [ ] Valid Twitter.com URL accepted: `https://twitter.com/i/spaces/1234567890`

### 2. UI/UX Tests

- [ ] Popup opens when clicking extension icon
- [ ] Input field accepts pasted text
- [ ] Enter key triggers download
- [ ] Button disabled during download
- [ ] Progress bar appears during download
- [ ] Progress percentage updates correctly
- [ ] Status messages update during download
- [ ] Success message appears on completion
- [ ] Error message appears on failure
- [ ] Success message auto-hides after 5 seconds

### 3. Download Flow Tests

#### Test Case 1: Short Space (5-10 minutes)

- [ ] Paste valid Space URL
- [ ] Click "Download Audio"
- [ ] Temporary tab opens and closes automatically
- [ ] M3U8 URL extracted successfully
- [ ] Progress updates show segment downloads
- [ ] Download completes in reasonable time (< 2 minutes)
- [ ] AAC file saved to Downloads folder
- [ ] File plays in media player
- [ ] Audio quality is good
- [ ] File size is reasonable (~1MB per minute)

#### Test Case 2: Medium Space (30-60 minutes)

- [ ] Same steps as Test Case 1
- [ ] Download completes successfully
- [ ] No memory issues
- [ ] File size proportional to duration

#### Test Case 3: Long Space (2+ hours)

- [ ] Same steps as Test Case 1
- [ ] Download completes without timeout
- [ ] Memory usage stays reasonable
- [ ] Large file saves correctly

## Error Handling Tests

### 1. Invalid/Private Spaces

- [ ] Private Space URL shows timeout error
- [ ] Non-existent Space shows timeout error
- [ ] Error message is user-friendly
- [ ] Can retry with different URL after error

### 2. Network Issues

- [ ] Disconnect WiFi during download
- [ ] Extension shows appropriate error
- [ ] Re-enable WiFi and retry works

### 3. Edge Cases

- [ ] Ended Space can still be downloaded
- [ ] Very long Space ID handled correctly
- [ ] Special characters in URL handled
- [ ] Multiple download attempts don't conflict

## Browser Console Tests

### Popup Console

1. Right-click extension icon → Inspect popup
2. Check for errors during:
   - [ ] Popup opening
   - [ ] URL validation
   - [ ] Download initiation
   - [ ] Progress updates

### Background Service Worker Console

1. Go to `chrome://extensions/`
2. Click "Inspect views: service worker"
3. Check for errors during:
   - [ ] Extension initialization
   - [ ] Tab creation
   - [ ] M3U8 extraction
   - [ ] Segment downloads
   - [ ] File merging
   - [ ] File saving

### Content Script Console

1. Open a Space page: `https://x.com/i/spaces/...`
2. Open DevTools (F12)
3. Check for:
   - [ ] "[Spaces Downloader] Content script loaded" message
   - [ ] M3U8 detection logs when Space loads
   - [ ] No JavaScript errors

## Performance Tests

### Memory Usage

1. Open Chrome Task Manager (Shift+Esc)
2. Start downloading a long Space
3. Monitor:
   - [ ] Extension memory usage stays under 500MB
   - [ ] No memory leaks after download completes
   - [ ] Temporary tab memory released after closing

### Download Speed

- [ ] Short Space (10 min): < 2 minutes download time
- [ ] Medium Space (30 min): < 5 minutes download time
- [ ] Long Space (2 hours): < 20 minutes download time

## File Quality Tests

### Audio File Verification

1. Download a test Space
2. Check file:
   - [ ] File extension is `.aac`
   - [ ] File opens in media player
   - [ ] Audio plays without errors
   - [ ] No audio glitches or gaps
   - [ ] Audio duration matches Space duration
   - [ ] File size is reasonable (~1MB/minute)

### Metadata Check

- [ ] Filename format: `twitter-space-[ID]-[TIMESTAMP].aac`
- [ ] File has correct MIME type (audio/aac)
- [ ] Can be imported into audio editing software

## Cross-Domain Tests

- [ ] Works with `x.com` URLs
- [ ] Works with `twitter.com` URLs
- [ ] Handles `pscp.tv` CDN requests correctly

## Persistence Tests

- [ ] Last used URL saved in storage
- [ ] Last used URL restored on popup open
- [ ] Storage cleared appropriately

## Regression Tests

After any code changes:

- [ ] Re-run all basic functionality tests
- [ ] Re-run at least one download flow test
- [ ] Check console for new errors
- [ ] Verify no UI/UX regressions

## Known Issues to Watch For

Document any issues found:

1. Issue: _______________
   - Steps to reproduce: _______________
   - Expected: _______________
   - Actual: _______________
   - Severity: _______________

## Sign-Off

- [ ] All critical tests passed
- [ ] All major tests passed
- [ ] Known issues documented
- [ ] Ready for use

---

**Tester Name**: _______________
**Date**: _______________
**Extension Version**: 1.0.0
**Chrome Version**: _______________
