/**
 * Background service worker for Twitter Spaces Audio Downloader
 */

// Store active download sessions
const downloadSessions = new Map();

// Listen for messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'START_DOWNLOAD') {
    handleDownloadRequest(message.spaceUrl);
    sendResponse({ status: 'started' });
  } else if (message.type === 'M3U8_FOUND') {
    handleM3u8Found(message.url, sender.tab?.id);
  }
  return true;
});

/**
 * Main download orchestration
 */
async function handleDownloadRequest(spaceUrl) {
  const sessionId = Date.now().toString();

  try {
    updateProgress(sessionId, 'Creating temporary tab...', 0);

    // Create temporary hidden tab
    const tab = await chrome.tabs.create({
      url: spaceUrl,
      active: false
    });

    // Store session
    downloadSessions.set(sessionId, {
      tabId: tab.id,
      spaceUrl,
      m3u8Url: null,
      status: 'waiting_for_m3u8'
    });

    // Wait for m3u8 URL with timeout
    const m3u8Url = await waitForM3u8(tab.id, 60000);

    updateProgress(sessionId, 'M3U8 URL found, closing tab...', 10);

    // Close temporary tab
    await chrome.tabs.remove(tab.id);

    updateProgress(sessionId, 'Downloading playlist...', 15);

    // Download and parse playlist
    const playlist = await fetchText(m3u8Url);
    const segments = parseM3u8(playlist, m3u8Url);

    updateProgress(sessionId, `Found ${segments.length} audio segments`, 20);

    // Download all segments
    const audioData = await downloadSegments(segments, sessionId);

    updateProgress(sessionId, 'Merging audio segments...', 90);

    // Merge segments
    const mergedAudio = mergeSegments(audioData);

    updateProgress(sessionId, 'Saving file...', 95);

    // Save as AAC file
    await saveAsAudioFile(mergedAudio, getFileName(spaceUrl));

    updateProgress(sessionId, 'Download complete!', 100);

    // Cleanup session
    downloadSessions.delete(sessionId);

  } catch (error) {
    console.error('[Background] Download error:', error);
    updateProgress(sessionId, `Error: ${error.message}`, -1);

    // Cleanup
    const session = downloadSessions.get(sessionId);
    if (session?.tabId) {
      try {
        await chrome.tabs.remove(session.tabId);
      } catch (e) {
        // Tab might already be closed
      }
    }
    downloadSessions.delete(sessionId);
  }
}

/**
 * Wait for m3u8 URL from content script
 */
function waitForM3u8(tabId, timeout = 60000) {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      cleanup();
      reject(new Error('Timeout waiting for m3u8 URL. Space may be private or ended.'));
    }, timeout);

    const messageListener = (message, sender) => {
      if (message.type === 'M3U8_FOUND' && sender.tab?.id === tabId) {
        cleanup();
        resolve(message.url);
      }
    };

    const cleanup = () => {
      clearTimeout(timeoutId);
      chrome.runtime.onMessage.removeListener(messageListener);
    };

    chrome.runtime.onMessage.addListener(messageListener);
  });
}

/**
 * Handle m3u8 URL found by content script
 */
function handleM3u8Found(url, tabId) {
  console.log('[Background] M3U8 found:', url, 'from tab:', tabId);
  // The waitForM3u8 promise will handle this
}

/**
 * Parse M3U8 playlist
 */
function parseM3u8(playlistText, baseUrl) {
  const lines = playlistText.split('\n');
  const segments = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (line && !line.startsWith('#')) {
      let segmentUrl = line;

      // Handle relative URLs
      if (!segmentUrl.startsWith('http')) {
        const baseUrlObj = new URL(baseUrl);
        const basePath = baseUrlObj.pathname.substring(0, baseUrlObj.pathname.lastIndexOf('/') + 1);
        segmentUrl = `${baseUrlObj.origin}${basePath}${segmentUrl}`;
      }

      segments.push(segmentUrl);
    }
  }

  return segments;
}

/**
 * Download all audio segments
 */
async function downloadSegments(segments, sessionId) {
  const audioChunks = [];
  const totalSegments = segments.length;

  for (let i = 0; i < segments.length; i++) {
    const segmentUrl = segments[i];
    const progress = 20 + Math.floor((i / totalSegments) * 70);

    updateProgress(sessionId, `Downloading segment ${i + 1}/${totalSegments}...`, progress);

    // Download with retry logic
    let retries = 3;
    let success = false;

    while (retries > 0 && !success) {
      try {
        const response = await fetch(segmentUrl);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const arrayBuffer = await response.arrayBuffer();
        audioChunks.push(new Uint8Array(arrayBuffer));
        success = true;
      } catch (error) {
        retries--;
        if (retries === 0) {
          throw new Error(`Failed to download segment ${i + 1}: ${error.message}`);
        }
        await sleep(1000); // Wait before retry
      }
    }
  }

  return audioChunks;
}

/**
 * Merge audio segments into single array
 */
function mergeSegments(audioChunks) {
  // Calculate total size
  const totalSize = audioChunks.reduce((sum, chunk) => sum + chunk.length, 0);

  // Create merged array
  const merged = new Uint8Array(totalSize);
  let offset = 0;

  for (const chunk of audioChunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }

  return merged;
}

/**
 * Save audio data as AAC file
 * Note: Service Workers don't have access to URL.createObjectURL,
 * so we convert to base64 data URL instead
 */
async function saveAsAudioFile(audioData, filename) {
  try {
    const fileSizeMB = audioData.length / (1024 * 1024);
    console.log(`[Background] Saving file: ${filename} (${fileSizeMB.toFixed(2)} MB)`);

    // Convert Uint8Array to base64 in chunks to avoid stack overflow
    const chunkSize = 32768; // 32KB chunks
    let base64 = '';

    // Show progress for large files
    const totalChunks = Math.ceil(audioData.length / chunkSize);

    for (let i = 0; i < audioData.length; i += chunkSize) {
      const chunk = audioData.subarray(i, Math.min(i + chunkSize, audioData.length));
      base64 += String.fromCharCode.apply(null, chunk);

      // Log progress for very large files
      if (fileSizeMB > 50 && i % (chunkSize * 100) === 0) {
        const progress = Math.floor((i / audioData.length) * 100);
        console.log(`[Background] Encoding progress: ${progress}%`);
      }
    }

    console.log('[Background] Base64 encoding complete, creating data URL...');

    // Encode to base64
    const base64Encoded = btoa(base64);

    // Create data URL
    const dataUrl = `data:audio/aac;base64,${base64Encoded}`;

    console.log('[Background] Initiating download...');

    // Download file
    await chrome.downloads.download({
      url: dataUrl,
      filename: filename,
      saveAs: true
    });

    console.log('[Background] File saved successfully:', filename);
  } catch (error) {
    console.error('[Background] Error saving file:', error);

    // More specific error messages
    if (error.message.includes('quota')) {
      throw new Error('File too large for data URL. Try a shorter Space or wait for future updates.');
    }

    throw new Error(`Failed to save file: ${error.message}`);
  }
}

/**
 * Generate filename from Space URL
 */
function getFileName(spaceUrl) {
  const spaceId = spaceUrl.match(/\/spaces\/([a-zA-Z0-9]+)/)?.[1] || 'unknown';
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
  return `twitter-space-${spaceId}-${timestamp}.aac`;
}

/**
 * Fetch text content
 */
async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch: HTTP ${response.status}`);
  }
  return response.text();
}

/**
 * Sleep utility
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Update download progress and notify popup
 * Also updates badge on extension icon
 */
function updateProgress(sessionId, message, progress) {
  console.log(`[Progress ${sessionId}] ${message} (${progress}%)`);

  // Update badge on extension icon (visible even when popup is closed)
  if (progress >= 0 && progress < 100) {
    // Show progress percentage
    chrome.action.setBadgeText({ text: `${progress}%` });
    chrome.action.setBadgeBackgroundColor({ color: '#1da1f2' }); // Twitter blue
  } else if (progress === 100) {
    // Download complete
    chrome.action.setBadgeText({ text: '✓' });
    chrome.action.setBadgeBackgroundColor({ color: '#22c55e' }); // Green
    // Clear badge after 5 seconds
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), 5000);
  } else if (progress < 0) {
    // Error
    chrome.action.setBadgeText({ text: '✗' });
    chrome.action.setBadgeBackgroundColor({ color: '#e0245e' }); // Red
    // Clear badge after 10 seconds
    setTimeout(() => chrome.action.setBadgeText({ text: '' }), 10000);
  }

  // Send to all popup instances
  chrome.runtime.sendMessage({
    type: 'DOWNLOAD_PROGRESS',
    sessionId,
    message,
    progress
  }).catch(() => {
    // Popup might be closed, ignore error
  });
}

console.log('[Background] Service worker initialized');
