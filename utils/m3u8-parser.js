/**
 * Parse a media playlist containing complete, unencrypted AAC segments.
 * Unsupported HLS modes fail explicitly instead of being saved as corrupt audio.
 * A live playlist yields only its current segment window; it is not a recorder.
 * @param {string} playlistText
 * @param {string} baseUrl
 * @returns {string[]}
 */
export function parseM3u8(playlistText, baseUrl) {
  const lines = playlistText
    .trim()
    .split(/\r?\n/)
    .map((line) => line.trim());
  if (lines[0] !== '#EXTM3U') throw new Error('The response is not an HLS playlist.');
  if (lines.some((line) => /^#EXT-X-(?:STREAM-INF|I-FRAME-STREAM-INF|MEDIA):/.test(line))) {
    throw new Error('Master playlists are not supported. A media playlist is required.');
  }
  if (lines.some((line) => /^#EXT-X-(?:MAP|BYTERANGE):/.test(line))) {
    throw new Error('Fragmented or byte-range HLS is not supported. AAC segments are required.');
  }
  if (
    lines.some(
      (line) =>
        line.startsWith('#EXT-X-KEY:') && !/(?:^#EXT-X-KEY:|,)METHOD=NONE(?:,|$)/.test(line),
    )
  ) {
    throw new Error('Encrypted HLS is not supported.');
  }

  /** @type {string[]} */
  const segments = [];
  let expectsSegment = false;
  for (const line of lines) {
    if (line.startsWith('#EXTINF:')) {
      if (expectsSegment) throw new Error('An HLS segment URL is missing.');
      expectsSegment = true;
    } else if (line && !line.startsWith('#')) {
      if (!expectsSegment) throw new Error('An HLS segment is missing its duration.');
      const url = new URL(line, baseUrl);
      if (url.protocol !== 'https:' || url.username || url.password) {
        throw new Error('HLS segments must use HTTPS URLs without credentials.');
      }
      segments.push(url.href);
      expectsSegment = false;
    }
  }
  if (expectsSegment || segments.length === 0)
    throw new Error('The HLS playlist has no complete segments.');
  return segments;
}
