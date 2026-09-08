import { errorMessage } from '../utils/errors.js';
import { normalizeSpaceUrl } from '../utils/url-validator.js';
import { audioDataUrl, audioFilename } from './audio.js';
import { CaptureRegistry } from './capture-registry.js';
import { downloadAudio } from './download.js';

/** @typedef {import('../utils/messages.js').ProgressMessage} ProgressMessage */
/** @typedef {{tabs: Pick<typeof chrome.tabs, 'create' | 'update' | 'remove'>, save: (options: chrome.downloads.DownloadOptions) => Promise<number>, publish: (message: ProgressMessage) => void, captures?: CaptureRegistry, fetcher?: typeof fetch}} ControllerOptions */

/** Coordinates the browser adapters; parsing and binary processing remain independent. */
export class DownloadController {
  /** @param {ControllerOptions} options */
  constructor(options) {
    this.tabs = options.tabs;
    this.save = options.save;
    this.publish = options.publish;
    this.fetcher = options.fetcher ?? fetch;
    this.captures = options.captures ?? new CaptureRegistry();
  }

  /** @param {string} input @returns {string} */
  start(input) {
    const spaceUrl = normalizeSpaceUrl(input);
    const sessionId = crypto.randomUUID();
    void this.run(sessionId, spaceUrl);
    return sessionId;
  }

  /** @param {string} sessionId @param {string} spaceUrl @returns {Promise<void>} */
  async run(sessionId, spaceUrl) {
    /** @type {number | undefined} */
    let tabId;
    /** @param {string} message @param {number} progress */
    const progress = (message, progress) =>
      this.publish({
        type: 'DOWNLOAD_PROGRESS',
        sessionId,
        message,
        progress,
      });

    try {
      progress('Creating temporary tab...', 0);
      const tab = await this.tabs.create({ url: 'about:blank', active: false });
      if (tab.id === undefined) throw new Error('Chrome did not create a temporary tab.');
      tabId = tab.id;
      const playlistPromise = this.captures.wait(tabId, sessionId, spaceUrl);
      const [playlistUrl] = await Promise.all([
        playlistPromise,
        Promise.resolve().then(() => this.tabs.update(tab.id, { url: spaceUrl })),
      ]);
      await this.tabs.remove(tabId).catch(() => {});
      tabId = undefined;

      progress('Downloading playlist...', 15);
      const audio = await downloadAudio(playlistUrl, {
        fetcher: this.fetcher,
        onProgress: progress,
      });
      progress('Saving file...', 95);
      await this.save({
        url: audioDataUrl(audio),
        filename: audioFilename(spaceUrl),
        saveAs: true,
      });
      progress('File sent to Chrome Downloads.', 100);
    } catch (error) {
      progress(`Error: ${errorMessage(error)}`, -1);
    } finally {
      if (tabId !== undefined) {
        this.captures.cancel(tabId, 'The download was stopped.');
        await this.tabs.remove(tabId).catch(() => {});
      }
    }
  }
}
