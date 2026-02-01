/**
 * Parses M3U8 playlist and extracts audio segment URLs
 * Adapted from x-space-summarizer
 */
export function parseM3u8(playlistText, baseUrl) {
  const lines = playlistText.split('\n');
  const segments = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    // Look for segment URLs (typically .aac, .ts, or .m4s files)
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
 * Gets the base URL from a full URL
 */
export function getBaseUrl(url) {
  const urlObj = new URL(url);
  const pathname = urlObj.pathname.substring(0, urlObj.pathname.lastIndexOf('/') + 1);
  return `${urlObj.origin}${pathname}`;
}
