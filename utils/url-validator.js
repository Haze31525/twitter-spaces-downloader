/**
 * Validates Twitter/X Spaces URLs
 */
export function isValidSpaceUrl(url) {
  if (!url) return false;

  // Check format: https://x.com/i/spaces/[ID] or https://twitter.com/i/spaces/[ID]
  const spacePattern = /^https:\/\/(x|twitter)\.com\/i\/spaces\/[a-zA-Z0-9]+/;
  return spacePattern.test(url);
}

/**
 * Extracts Space ID from URL
 */
export function extractSpaceId(url) {
  const match = url.match(/\/spaces\/([a-zA-Z0-9]+)/);
  return match ? match[1] : null;
}

/**
 * Normalizes Space URL to x.com format
 */
export function normalizeSpaceUrl(url) {
  return url.replace('twitter.com', 'x.com');
}
