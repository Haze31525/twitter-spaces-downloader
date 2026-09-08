import { DownloadController } from './services/download-controller.js';
import { publishProgress } from './services/progress.js';
import { errorMessage } from './utils/errors.js';
import { isPlaylistFound, isRequestCapture, isStartDownload } from './utils/messages.js';

const controller = new DownloadController({
  tabs: chrome.tabs,
  save: (options) => chrome.downloads.download(options),
  publish: publishProgress,
});

chrome.runtime.onMessage.addListener((/** @type {unknown} */ message, sender, sendResponse) => {
  if (isStartDownload(message)) {
    try {
      if (sender.url !== chrome.runtime.getURL('popup/popup.html')) {
        throw new Error('Downloads must be started from the extension popup.');
      }
      sendResponse({ status: 'started', sessionId: controller.start(message.spaceUrl) });
    } catch (error) {
      sendResponse({ status: 'error', error: errorMessage(error) });
    }
  } else if (isRequestCapture(message)) {
    sendResponse(controller.captures.authorize(sender));
  } else if (isPlaylistFound(message)) {
    sendResponse({ accepted: controller.captures.accept(message, sender) });
  }
  return false;
});

chrome.tabs.onRemoved.addListener((tabId) => {
  controller.captures.cancel(tabId, 'The temporary tab was closed before a playlist was found.');
});
