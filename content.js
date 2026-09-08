/**
 * MV3 content scripts are classic scripts. The IIFE keeps state isolated without
 * a bundler. Resource timing observes the page's requests; patching fetch/XHR in
 * the isolated content-script world would not intercept the page's own calls.
 */
(() => {
  /** @typedef {import('./utils/messages.js').CaptureResponse} CaptureResponse */
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let retryTimer;
  /** @type {PerformanceObserver | undefined} */
  let observer;
  let stopped = false;
  let playlistFound = false;
  /** @type {Set<string>} */
  const reportedUrls = new Set();

  /** @returns {void} */
  function stop() {
    stopped = true;
    clearTimeout(retryTimer);
    observer?.disconnect();
  }

  /** @param {string} url @param {string} sessionId @returns {Promise<void>} */
  async function reportPlaylist(url, sessionId) {
    if (
      stopped ||
      playlistFound ||
      reportedUrls.has(url) ||
      !/\/playlist_[^/]+\.m3u8(?:[?#]|$)/.test(url)
    )
      return;
    reportedUrls.add(url);
    try {
      /** @type {{accepted?: boolean} | undefined} */
      const response = await chrome.runtime.sendMessage({
        type: 'M3U8_FOUND',
        sessionId,
        url,
      });
      if (response?.accepted) {
        playlistFound = true;
        stop();
      }
    } catch {
      stop(); // The extension was reloaded or the background context is gone.
    }
  }

  /** Restrict clicks to playback controls in the explicitly authorized Space tab.
   * @returns {boolean}
   */
  function clickPlay() {
    const selector =
      'button, [role="button"][aria-label*="play" i], [role="button"][data-testid*="play" i]';
    for (const button of document.querySelectorAll(selector)) {
      if (!(button instanceof HTMLElement) || button.closest('[data-testid="videoPlayer"]'))
        continue;
      const label = button.getAttribute('aria-label')?.toLowerCase() ?? '';
      const testId = button.getAttribute('data-testid')?.toLowerCase() ?? '';
      const hasPlayLabel =
        label.includes('play') ||
        testId.includes('play') ||
        /^(?:play|replay|listen to recording)$/i.test(button.textContent?.trim() ?? '');
      if (
        !hasPlayLabel ||
        label.includes('video') ||
        button.getAttribute('aria-disabled') === 'true' ||
        (button instanceof HTMLButtonElement && button.disabled)
      )
        continue;
      button.click();
      return true;
    }
    return false;
  }

  /** @param {number} [attempt] @returns {void} */
  function tryPlayback(attempt = 1) {
    if (stopped || playlistFound || clickPlay() || attempt >= 10) return;
    retryTimer = setTimeout(() => tryPlayback(attempt + 1), 1000);
  }

  /** @param {string} sessionId @returns {void} */
  function startCapture(sessionId) {
    if (stopped) return;
    if (typeof PerformanceObserver !== 'undefined') {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) void reportPlaylist(entry.name, sessionId);
      });
      observer.observe({ type: 'resource', buffered: true });
    }
    for (const entry of performance.getEntriesByType('resource')) {
      void reportPlaylist(entry.name, sessionId);
    }
    retryTimer = setTimeout(() => tryPlayback(), 500);
  }

  /** @returns {Promise<void>} */
  async function initialize() {
    try {
      /** @type {CaptureResponse | undefined} */
      const response = await chrome.runtime.sendMessage({ type: 'REQUEST_CAPTURE' });
      if (!response?.active || typeof response.sessionId !== 'string') return;
      const sessionId = response.sessionId;
      window.addEventListener('pagehide', stop, { once: true });
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => startCapture(sessionId), {
          once: true,
        });
      } else {
        startCapture(sessionId);
      }
    } catch {
      stop();
    }
  }

  void initialize();
})();
