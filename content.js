/**
 * Content script for intercepting m3u8 URLs from Twitter Spaces
 * Adapted from x-space-summarizer
 */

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
      if (this._url && this._url.includes('.m3u8')) {
        console.log('[Spaces Downloader] M3U8 URL detected via XHR:', this._url);
        chrome.runtime.sendMessage({
          type: 'M3U8_FOUND',
          url: this._url
        });
      }
    });
    return originalSend.call(this, ...args);
  };
})();

// Intercept Fetch requests
(function() {
  const originalFetch = window.fetch;

  window.fetch = function(url, ...args) {
    if (url && url.toString().includes('.m3u8')) {
      console.log('[Spaces Downloader] M3U8 URL detected via Fetch:', url);
      chrome.runtime.sendMessage({
        type: 'M3U8_FOUND',
        url: url.toString()
      });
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
        if (entry.name && entry.name.includes('.m3u8')) {
          console.log('[Spaces Downloader] M3U8 URL detected via Performance API:', entry.name);
          chrome.runtime.sendMessage({
            type: 'M3U8_FOUND',
            url: entry.name
          });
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
      if (entry.name && entry.name.includes('.m3u8')) {
        console.log('[Spaces Downloader] M3U8 URL found in existing entries:', entry.name);
        chrome.runtime.sendMessage({
          type: 'M3U8_FOUND',
          url: entry.name
        });
      }
    }
  } catch (error) {
    console.error('[Spaces Downloader] Error checking existing entries:', error);
  }
}

// Initialize monitoring
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    monitorPerformanceEntries();
    checkExistingEntries();
  });
} else {
  monitorPerformanceEntries();
  checkExistingEntries();
}

console.log('[Spaces Downloader] Content script loaded');
