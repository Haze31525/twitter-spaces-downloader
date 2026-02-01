# Changelog

All notable changes to Twitter Spaces Audio Downloader will be documented in this file.

## [1.0.3] - 2026-02-02

### ✨ New Features

#### Badge Progress Indicator
- **Added badge on extension icon showing download progress**
- Shows percentage (0%-100%) on icon
- Works even when popup is closed
- Color indicators:
  - 🔵 Blue badge - Downloading (0-99%)
  - ✅ Green badge - Complete (100%)
  - ❌ Red badge - Error

**Benefits**:
- Can close popup during download
- Still see progress on extension icon
- Visual feedback for completion/errors
- Auto-clears after 5-10 seconds

**How it looks**:
```
Extension icon shows:
  "45%" - Currently downloading (45% complete)
  "✓"   - Download finished successfully
  "✗"   - Error occurred
```

---

## [1.0.2] - 2026-02-02

### 🔧 Critical Fixes

#### Service Worker Compatibility
- **Fixed `URL.createObjectURL is not a function` error**
- Service Workers in Manifest V3 don't have access to DOM APIs
- Replaced blob URL approach with base64 data URL
- Added chunked encoding to prevent stack overflow on large files
- Added progress logging for files > 50MB

**Technical Details**:
```javascript
// Before (doesn't work in Service Worker):
const url = URL.createObjectURL(blob);
await chrome.downloads.download({ url });

// After (works in Service Worker):
const base64 = btoa(binaryString);
const dataUrl = `data:audio/aac;base64,${base64}`;
await chrome.downloads.download({ url: dataUrl });
```

**Limitations**:
- Very large files (>200MB) may hit browser data URL limits
- Base64 encoding adds ~33% overhead
- For most Spaces (<2 hours) this works fine

### 🐛 Bug Fixes
- Fixed file saving in Manifest V3 Service Worker context
- Added better error messages for quota/size issues
- Improved logging for large file encoding

---

## [1.0.1] - 2026-02-01

### 🔧 Critical Fixes

#### Auto-Play Functionality
- **Added automatic Play button click** - Recorded Spaces don't load `playlist_*.m3u8` until playback starts
- Retry logic with 10 attempts (1-second intervals) to find Play button
- Multiple selector strategies to find the button reliably

#### M3U8 Filtering
- **Filter only `playlist_*.m3u8` files** - Twitter Spaces uses multiple m3u8 variants
- Only the files starting with `playlist_` contain the actual audio segments
- Example: `playlist_16676939332149258083.m3u8` ✓
- Other m3u8 files (master playlists, etc.) are now ignored ✗

### 📝 Technical Details

**Valid Playlist URL Format**:
```
https://prod-fastly-us-west-1.video.pscp.tv/Transcoding/v1/hls/
  [TOKEN]/non_transcode/us-west-1/periscope-replay-direct-prod-us-west-1-public/
  audio-space/playlist_[ID].m3u8?type=replay
```

**Key Changes in content.js**:
- Added `isValidPlaylistUrl()` - Validates filename starts with "playlist_"
- Added `notifyPlaylistFound()` - Prevents duplicate notifications
- Added `findAndClickPlayButton()` - Searches for Play button with multiple selectors
- Added `autoPlayWithRetry()` - Retry mechanism for Play button
- Updated all interception points (XHR, Fetch, Performance API) to filter playlists

### 🐛 Bug Fixes
- Fixed: M3U8 timeout on recorded Spaces (wasn't auto-playing)
- Fixed: Wrong m3u8 file detection (was catching all .m3u8 files)
- Fixed: Duplicate playlist notifications

### 🎯 Why This Matters

Without auto-play:
- Recorded Spaces wouldn't load playlist files
- Extension would timeout after 60 seconds
- User would get "Timeout waiting for m3u8" error

With auto-play:
- ✅ Extension automatically starts playback
- ✅ `playlist_*.m3u8` loads within seconds
- ✅ Download proceeds normally

---

## [1.0.0] - 2026-02-01

### 🎉 Initial Release

#### Core Features
- Manual Space URL input via popup
- Temporary tab for m3u8 extraction
- Sequential segment downloading with retry
- Real-time progress tracking
- AAC format output (native)
- Comprehensive error handling

#### Components
- Manifest V3 configuration
- Background service worker
- Content script for m3u8 interception
- Popup UI with progress bar
- URL validation utilities
- M3U8 parser

#### Documentation
- Complete README with installation guide
- Quick start guide
- Testing checklist
- Developer documentation
- Implementation summary

---

## Git Workflow

### Initial Setup
```bash
cd twitter-spaces-downloader
git init
git add .
git commit -m "Initial commit: Twitter Spaces Audio Downloader"
```

### Making Changes
```bash
# 1. Make your changes to files
# 2. Check what changed
git status
git diff

# 3. Stage changes
git add <file>
# or stage all changes
git add .

# 4. Commit with descriptive message
git commit -m "Brief description

Detailed explanation of what changed and why.

Co-Authored-By: Claude Sonnet 4.5 <noreply@anthropic.com>"
```

### Viewing History
```bash
# See commit history
git log

# See changes in a commit
git show <commit-hash>

# See file at specific commit
git show <commit-hash>:<file-path>
```

### Branches (Future)
```bash
# Create a feature branch
git checkout -b feature/new-feature

# Work on feature, commit changes
git add .
git commit -m "Add new feature"

# Switch back to main
git checkout master

# Merge feature
git merge feature/new-feature
```

### Remote Repository (Future)
```bash
# Add remote (GitHub, GitLab, etc.)
git remote add origin <url>

# Push to remote
git push -u origin master

# Pull from remote
git pull origin master
```

---

## Version Naming Convention

- **Major (X.0.0)**: Breaking changes, complete rewrites
- **Minor (1.X.0)**: New features, significant improvements
- **Patch (1.0.X)**: Bug fixes, small tweaks

Current version: **1.0.1** (bug fix release)
