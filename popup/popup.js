/**
 * Popup UI logic for Twitter Spaces Audio Downloader
 */

// DOM elements
const spaceUrlInput = document.getElementById('spaceUrl');
const downloadBtn = document.getElementById('downloadBtn');
const urlError = document.getElementById('urlError');
const progressContainer = document.getElementById('progressContainer');
const progressFill = document.getElementById('progressFill');
const statusMessage = document.getElementById('statusMessage');
const errorContainer = document.getElementById('errorContainer');
const errorMessage = document.getElementById('errorMessage');
const successContainer = document.getElementById('successContainer');

// State
let isDownloading = false;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  // Load saved URL if any
  chrome.storage.local.get(['lastSpaceUrl'], (result) => {
    if (result.lastSpaceUrl) {
      spaceUrlInput.value = result.lastSpaceUrl;
    }
  });

  // Event listeners
  downloadBtn.addEventListener('click', handleDownload);
  spaceUrlInput.addEventListener('input', clearValidationError);
  spaceUrlInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !isDownloading) {
      handleDownload();
    }
  });

  // Listen for progress updates
  chrome.runtime.onMessage.addListener((message) => {
    if (message.type === 'DOWNLOAD_PROGRESS') {
      handleProgressUpdate(message);
    }
  });
});

/**
 * Validate Space URL
 */
function validateSpaceUrl(url) {
  if (!url || url.trim() === '') {
    return { valid: false, error: 'Please enter a Space URL' };
  }

  const spacePattern = /^https:\/\/(x|twitter)\.com\/i\/spaces\/[a-zA-Z0-9]+/;
  if (!spacePattern.test(url)) {
    return {
      valid: false,
      error: 'Invalid Space URL. Expected format: https://x.com/i/spaces/...'
    };
  }

  return { valid: true };
}

/**
 * Handle download button click
 */
async function handleDownload() {
  if (isDownloading) return;

  const spaceUrl = spaceUrlInput.value.trim();

  // Validate URL
  const validation = validateSpaceUrl(spaceUrl);
  if (!validation.valid) {
    showValidationError(validation.error);
    return;
  }

  // Save URL
  chrome.storage.local.set({ lastSpaceUrl: spaceUrl });

  // Start download
  startDownload(spaceUrl);
}

/**
 * Start the download process
 */
function startDownload(spaceUrl) {
  isDownloading = true;

  // Update UI
  downloadBtn.disabled = true;
  downloadBtn.textContent = 'Downloading...';
  spaceUrlInput.disabled = true;

  // Hide previous messages
  errorContainer.classList.add('hidden');
  successContainer.classList.add('hidden');

  // Show progress
  progressContainer.classList.remove('hidden');
  updateProgress('Starting download...', 0);

  // Send message to background
  chrome.runtime.sendMessage({
    type: 'START_DOWNLOAD',
    spaceUrl: spaceUrl
  }, (response) => {
    if (chrome.runtime.lastError) {
      showError('Failed to start download: ' + chrome.runtime.lastError.message);
    }
  });
}

/**
 * Handle progress updates from background
 */
function handleProgressUpdate(message) {
  const { progress, message: msg } = message;

  if (progress < 0) {
    // Error occurred
    showError(msg);
  } else if (progress >= 100) {
    // Download complete
    showSuccess();
  } else {
    // Update progress
    updateProgress(msg, progress);
  }
}

/**
 * Update progress bar and message
 */
function updateProgress(message, percent) {
  statusMessage.textContent = message;
  progressFill.style.width = `${percent}%`;
}

/**
 * Show validation error
 */
function showValidationError(error) {
  urlError.textContent = error;
  spaceUrlInput.classList.add('error');
}

/**
 * Clear validation error
 */
function clearValidationError() {
  urlError.textContent = '';
  spaceUrlInput.classList.remove('error');
}

/**
 * Show error message
 */
function showError(message) {
  isDownloading = false;

  // Reset UI
  downloadBtn.disabled = false;
  downloadBtn.textContent = 'Download Audio';
  spaceUrlInput.disabled = false;

  // Hide progress
  progressContainer.classList.add('hidden');

  // Show error
  errorMessage.textContent = message;
  errorContainer.classList.remove('hidden');
}

/**
 * Show success message
 */
function showSuccess() {
  isDownloading = false;

  // Reset UI
  downloadBtn.disabled = false;
  downloadBtn.textContent = 'Download Audio';
  spaceUrlInput.disabled = false;

  // Hide progress
  progressContainer.classList.add('hidden');

  // Show success
  successContainer.classList.remove('hidden');

  // Auto-hide success message after 5 seconds
  setTimeout(() => {
    successContainer.classList.add('hidden');
  }, 5000);
}

console.log('[Popup] Script loaded');
