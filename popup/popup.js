import { errorMessage } from '../utils/errors.js';
import { isProgressMessage } from '../utils/messages.js';
import { normalizeSpaceUrl } from '../utils/url-validator.js';
import { PopupView } from './view.js';

/** @typedef {import('../utils/messages.js').StartResponse} StartResponse */
/** @typedef {import('../utils/messages.js').ProgressMessage} ProgressMessage */
const view = new PopupView();
/** @type {string | undefined} */
let sessionId;
let isDownloading = false;
/** @type {Map<string, ProgressMessage>} */
const pendingUpdates = new Map();

/** @param {ProgressMessage} update @returns {void} */
function showProgress(update) {
  if (update.progress < 0 || update.progress >= 100) {
    isDownloading = false;
    view.finish(update.progress < 0 ? update.message : undefined);
  } else {
    view.progress(update.message, update.progress);
  }
}

/** @returns {Promise<void>} */
async function handleDownload() {
  if (isDownloading) return;
  let spaceUrl;
  try {
    spaceUrl = normalizeSpaceUrl(view.url.trim());
  } catch (error) {
    view.validationError(errorMessage(error));
    return;
  }

  isDownloading = true;
  sessionId = undefined;
  pendingUpdates.clear();
  view.begin();
  try {
    await chrome.storage.local.set({ lastSpaceUrl: spaceUrl });
    /** @type {StartResponse | undefined} */
    const response = await chrome.runtime.sendMessage({ type: 'START_DOWNLOAD', spaceUrl });
    if (response?.status !== 'started') {
      throw new Error(response?.error ?? 'The background worker did not start a download.');
    }
    sessionId = response.sessionId;
    const pending = pendingUpdates.get(sessionId);
    pendingUpdates.clear();
    if (pending) showProgress(pending);
  } catch (error) {
    isDownloading = false;
    view.finish(errorMessage(error));
  }
}

view.bind(() => {
  void handleDownload();
});
chrome.runtime.onMessage.addListener((/** @type {unknown} */ update) => {
  if (!isProgressMessage(update) || !isDownloading) return;
  if (sessionId === undefined) pendingUpdates.set(update.sessionId, update);
  else if (update.sessionId === sessionId) showProgress(update);
});

void chrome.storage.local
  .get(['lastSpaceUrl'])
  .then((stored) => {
    if (typeof stored.lastSpaceUrl === 'string' && !view.url) view.url = stored.lastSpaceUrl;
  })
  .catch(() => {
    // A missing saved preference does not prevent a download.
  });
