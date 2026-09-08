/** @param {string} value @returns {URL | null} */
function parseSpaceUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' &&
      ['x.com', 'twitter.com'].includes(url.hostname) &&
      !url.username &&
      !url.password &&
      !url.port &&
      /^\/i\/spaces\/[a-zA-Z0-9]+(?:\/peek)?\/?$/.test(url.pathname)
      ? url
      : null;
  } catch {
    return null;
  }
}

/** @param {string} value @returns {boolean} */
export function isValidSpaceUrl(value) {
  return parseSpaceUrl(value) !== null;
}

/** @param {string} value @returns {string | null} */
export function extractSpaceId(value) {
  return parseSpaceUrl(value)?.pathname.split('/')[3] ?? null;
}

/** @param {string} value @returns {string} */
export function normalizeSpaceUrl(value) {
  const id = extractSpaceId(value);
  if (!id) throw new Error('Enter a valid https://x.com/i/spaces/... URL.');
  return `https://x.com/i/spaces/${id}`;
}

/** Only the CDN already covered by the extension's host permission is accepted.
 * @param {string} value @returns {boolean}
 */
export function isPlaylistUrl(value) {
  try {
    const url = new URL(value);
    return (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      (url.hostname === 'pscp.tv' || url.hostname.endsWith('.pscp.tv')) &&
      url.pathname.endsWith('.m3u8')
    );
  } catch {
    return false;
  }
}
