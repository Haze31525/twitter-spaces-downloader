/**
 * Content script for intercepting m3u8 URLs from Twitter Spaces
 * Adapted from x-space-summarizer
 * CRITICAL: Must click Play button first to trigger playlist_*.m3u8 loading
 */

// Track if we've already found a valid playlist
let playlistFound = false;

/**
 * Check if m3u8 URL is a valid playlist (starts with "playlist_")
 */
function isValidPlaylistUrl(url) {
  if (!url || !url.includes('.m3u8')) return false;

  // Extract filename from URL
  const urlParts = url.split('/');
  const filename = urlParts[urlParts.length - 1];

  // Check if filename starts with "playlist_"
  const isValid = filename.startsWith('playlist_');

  if (isValid) {
    console.log('[Spaces Downloader] Valid playlist found:', filename);
  }

  return isValid;
}

/**
 * Send playlist URL to background (only once)
 */
function notifyPlaylistFound(url) {
  if (playlistFound) return; // Already found, ignore duplicates

  playlistFound = true;
  console.log('[Spaces Downloader] Sending playlist to background:', url);

  chrome.runtime.sendMessage({
    type: 'M3U8_FOUND',
    url: url
  });
}

// Intercept XHR requests
(function() {
  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function(method, url, ...args) {
    this._url = url;
    return originalOpen.call(this, method, url, ...args);
  };

  XMLHttpRequest.prototype.send = function(...args) {
    this.addEventListener('load', function() {
      if (this._url && isValidPlaylistUrl(this._url)) {
        console.log('[Spaces Downloader] M3U8 URL detected via XHR:', this._url);
        notifyPlaylistFound(this._url);
      }
    });
    return originalSend.call(this, ...args);
  };
})();

// Intercept Fetch requests
(function() {
  const originalFetch = window.fetch;

  window.fetch = function(url, ...args) {
    const urlString = url ? url.toString() : '';
    if (urlString && isValidPlaylistUrl(urlString)) {
      console.log('[Spaces Downloader] M3U8 URL detected via Fetch:', urlString);
      notifyPlaylistFound(urlString);
    }
    return originalFetch.call(this, url, ...args);
  };
})();

// Monitor Performance API for network requests
function monitorPerformanceEntries() {
  if (!window.PerformanceObserver) return;

  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name && isValidPlaylistUrl(entry.name)) {
          console.log('[Spaces Downloader] M3U8 URL detected via Performance API:', entry.name);
          notifyPlaylistFound(entry.name);
        }
      }
    });

    observer.observe({ entryTypes: ['resource'] });
  } catch (error) {
    console.error('[Spaces Downloader] Performance observer error:', error);
  }
}

// Check existing performance entries
function checkExistingEntries() {
  try {
    const entries = performance.getEntriesByType('resource');
    for (const entry of entries) {
      if (entry.name && isValidPlaylistUrl(entry.name)) {
        console.log('[Spaces Downloader] M3U8 URL found in existing entries:', entry.name);
        notifyPlaylistFound(entry.name);
      }
    }
  } catch (error) {
    console.error('[Spaces Downloader] Error checking existing entries:', error);
  }
}

/**
 * Find and click the Play button to start Space playback
 * This triggers the playlist_*.m3u8 file loading
 */
function findAndClickPlayButton() {
  console.log('[Spaces Downloader] Looking for Play button...');

  // Try multiple selectors for the Play button
  const selectors = [
    'button[aria-label*="Play"]',
    'button[aria-label*="Playback"]',
    'button[data-testid*="play"]',
    'button[data-testid="audioSpacesButton"]',
    'div[role="button"][aria-label*="Play"]',
    // Generic button search
    'button'
  ];

  for (const selector of selectors) {
    try {
      const buttons = document.querySelectorAll(selector);

      for (const button of buttons) {
        const ariaLabel = button.getAttribute('aria-label') || '';
        const textContent = button.textContent || '';
        const dataTestId = button.getAttribute('data-testid') || '';

        // Check if this looks like a Play button
        if (
          ariaLabel.toLowerCase().includes('play') ||
          textContent.toLowerCase().includes('play') ||
          dataTestId.toLowerCase().includes('play') ||
          ariaLabel.toLowerCase().includes('playback')
        ) {
          console.log('[Spaces Downloader] Found Play button:', {
            selector,
            ariaLabel,
            textContent,
            dataTestId
          });

          // Click the button
          button.click();
          console.log('[Spaces Downloader] Play button clicked!');

          return true;
        }
      }
    } catch (error) {
      console.error('[Spaces Downloader] Error with selector', selector, error);
    }
  }

  console.log('[Spaces Downloader] Play button not found, will retry...');
  return false;
}

/**
 * Retry finding and clicking Play button with delays
 */
function autoPlayWithRetry(maxAttempts = 10, delayMs = 1000) {
  let attempts = 0;

  const tryPlay = () => {
    attempts++;
    console.log(`[Spaces Downloader] Auto-play attempt ${attempts}/${maxAttempts}`);

    if (findAndClickPlayButton()) {
      console.log('[Spaces Downloader] Auto-play successful!');
      return;
    }

    if (attempts < maxAttempts) {
      setTimeout(tryPlay, delayMs);
    } else {
      console.log('[Spaces Downloader] Auto-play failed after', maxAttempts, 'attempts');
      console.log('[Spaces Downloader] User may need to click Play manually');
    }
  };

  // Start trying after a short delay to let page load
  setTimeout(tryPlay, 500);
}

// Initialize monitoring
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    monitorPerformanceEntries();
    checkExistingEntries();
    autoPlayWithRetry();
  });
} else {
  monitorPerformanceEntries();
  checkExistingEntries();
  autoPlayWithRetry();
}

console.log('[Spaces Downloader] Content script loaded');
