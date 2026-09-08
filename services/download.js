import { errorMessage } from '../utils/errors.js';
import { parseM3u8 } from '../utils/m3u8-parser.js';
import { isPackedAac, mergeSegments } from './audio.js';

/** @typedef {{fetcher?: typeof fetch, onProgress?: (message: string, progress: number) => void, sleep?: (ms: number) => Promise<void>, maxAttempts?: number}} DownloadOptions */

/** @param {number} ms @returns {Promise<void>} */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** @param {string} url @param {typeof fetch} fetcher @returns {Promise<Response>} */
async function fetchResource(url, fetcher) {
  const response = await fetcher(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

/** @param {readonly string[]} segments @param {DownloadOptions} [options] @returns {Promise<Uint8Array[]>} */
export async function downloadSegments(segments, options = {}) {
  const { fetcher = fetch, onProgress = () => {}, sleep: pause = sleep, maxAttempts = 3 } = options;
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1)
    throw new Error('maxAttempts must be a positive integer.');
  const chunks = [];
  for (const [index, url] of segments.entries()) {
    onProgress(
      `Downloading segment ${index + 1}/${segments.length}...`,
      20 + Math.floor((index / segments.length) * 70),
    );
    /** @type {Uint8Array | undefined} */
    let chunk;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await fetchResource(url, fetcher);
        chunk = new Uint8Array(await response.arrayBuffer());
        break;
      } catch (error) {
        if (attempt === maxAttempts)
          throw new Error(`Failed to download segment ${index + 1}: ${errorMessage(error)}`);
        await pause(1000);
      }
    }
    if (!chunk || !isPackedAac(chunk))
      throw new Error(`Segment ${index + 1} is not supported packed AAC audio.`);
    chunks.push(chunk);
  }
  return chunks;
}

/** @param {string} playlistUrl @param {DownloadOptions} [options] @returns {Promise<Uint8Array>} */
export async function downloadAudio(playlistUrl, options = {}) {
  const response = await fetchResource(playlistUrl, options.fetcher ?? fetch);
  const segments = parseM3u8(await response.text(), response.url || playlistUrl);
  options.onProgress?.(`Found ${segments.length} audio segments`, 20);
  const chunks = await downloadSegments(segments, options);
  options.onProgress?.('Merging audio segments...', 90);
  return mergeSegments(chunks);
}
