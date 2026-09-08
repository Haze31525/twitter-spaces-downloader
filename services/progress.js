/** @typedef {import('../utils/messages.js').ProgressMessage} ProgressMessage */

/** @type {ReturnType<typeof setTimeout> | undefined} */
let badgeTimer;

/** A closed popup must never abort its background download.
 * @param {ProgressMessage} update @returns {void}
 */
export function publishProgress(update) {
  clearTimeout(badgeTimer);
  const { progress } = update;
  const text = progress < 0 ? '✗' : progress >= 100 ? '✓' : `${progress}%`;
  const color = progress < 0 ? '#e0245e' : progress >= 100 ? '#22c55e' : '#1da1f2';
  void chrome.action.setBadgeText({ text }).catch(() => {});
  void chrome.action.setBadgeBackgroundColor({ color }).catch(() => {});
  if (progress < 0 || progress >= 100) {
    badgeTimer = setTimeout(
      () => {
        void chrome.action.setBadgeText({ text: '' }).catch(() => {});
      },
      progress < 0 ? 10000 : 5000,
    );
  }
  void chrome.runtime.sendMessage(update).catch(() => {});
}
