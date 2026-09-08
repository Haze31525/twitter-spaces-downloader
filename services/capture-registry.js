import { extractSpaceId, isPlaylistUrl } from '../utils/url-validator.js';

/** @typedef {import('../utils/messages.js').CaptureResponse} CaptureResponse */
/** @typedef {import('../utils/messages.js').PlaylistFound} PlaylistFound */
/** @typedef {{sessionId: string, spaceId: string | null, resolve: (url: string) => void, reject: (error: Error) => void, timer: ReturnType<typeof setTimeout>}} Capture */

/** Owns playlist waiters and authorizes only the temporary tab created for a download. */
export class CaptureRegistry {
  /** @type {Map<number, Capture>} */
  #captures = new Map();

  /** @param {number} [timeoutMs] */
  constructor(timeoutMs = 60000) {
    this.timeoutMs = timeoutMs;
  }

  /** Register before navigating the blank tab so fast content scripts cannot race registration.
   * @param {number} tabId @param {string} sessionId @param {string} spaceUrl
   * @returns {Promise<string>}
   */
  wait(tabId, sessionId, spaceUrl) {
    if (this.#captures.has(tabId)) throw new Error('A capture already exists for this tab.');
    return new Promise((resolve, reject) => {
      const timer = setTimeout(
        () =>
          this.cancel(
            tabId,
            'Timeout waiting for a playlist. The Space may be private or unavailable.',
          ),
        this.timeoutMs,
      );
      this.#captures.set(tabId, {
        sessionId,
        spaceId: extractSpaceId(spaceUrl),
        resolve,
        reject,
        timer,
      });
    });
  }

  /** @param {chrome.runtime.MessageSender} sender @returns {CaptureResponse} */
  authorize(sender) {
    const capture = sender.tab?.id === undefined ? undefined : this.#captures.get(sender.tab.id);
    if (
      !capture ||
      sender.frameId !== 0 ||
      !capture.spaceId ||
      extractSpaceId(sender.url ?? '') !== capture.spaceId
    )
      return { active: false };
    return { active: true, sessionId: capture.sessionId };
  }

  /** @param {PlaylistFound} message @param {chrome.runtime.MessageSender} sender @returns {boolean} */
  accept(message, sender) {
    const authorization = this.authorize(sender);
    if (
      !authorization.active ||
      authorization.sessionId !== message.sessionId ||
      sender.tab?.id === undefined ||
      !isPlaylistUrl(message.url)
    )
      return false;
    const capture = this.#take(sender.tab.id);
    capture?.resolve(message.url);
    return capture !== undefined;
  }

  /** @param {number} tabId @param {string} reason @returns {void} */
  cancel(tabId, reason) {
    this.#take(tabId)?.reject(new Error(reason));
  }

  /** @param {number} tabId @returns {Capture | undefined} */
  #take(tabId) {
    const capture = this.#captures.get(tabId);
    if (capture) {
      clearTimeout(capture.timer);
      this.#captures.delete(tabId);
    }
    return capture;
  }
}
