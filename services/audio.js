import { extractSpaceId } from '../utils/url-validator.js';

/**
 * Verify the ADTS sync word, allowing the ID3 metadata prefix used by packed AAC.
 * This does not decode AAC or repair a damaged stream.
 * @param {Uint8Array} chunk
 * @returns {boolean}
 */
export function isPackedAac(chunk) {
  let offset = 0;
  while (chunk[offset] === 0x49 && chunk[offset + 1] === 0x44 && chunk[offset + 2] === 0x33) {
    if (chunk.length < offset + 10) return false;
    const sizeBytes = chunk.subarray(offset + 6, offset + 10);
    if (sizeBytes.some((byte) => byte >= 128)) return false;
    const size = sizeBytes.reduce((total, byte) => total * 128 + byte, 0);
    const hasFooter = chunk[offset + 3] === 4 && ((chunk[offset + 5] ?? 0) & 0x10) !== 0;
    offset += 10 + size + (hasFooter ? 10 : 0);
  }
  return (
    chunk.length >= offset + 7 &&
    chunk[offset] === 0xff &&
    ((chunk[offset + 1] ?? 0) & 0xf6) === 0xf0
  );
}

/** @param {readonly Uint8Array[]} chunks @returns {Uint8Array} */
export function mergeSegments(chunks) {
  const merged = new Uint8Array(chunks.reduce((size, chunk) => size + chunk.length, 0));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  return merged;
}

/** Service workers have no URL.createObjectURL; encode in chunks to avoid argument limits.
 * @param {Uint8Array} audio @returns {string}
 */
export function audioDataUrl(audio) {
  const chunks = [];
  for (let offset = 0; offset < audio.length; offset += 32768) {
    chunks.push(String.fromCharCode(...audio.subarray(offset, offset + 32768)));
  }
  return `data:audio/aac;base64,${btoa(chunks.join(''))}`;
}

/** @param {string} spaceUrl @param {Date} [now] @returns {string} */
export function audioFilename(spaceUrl, now = new Date()) {
  const id = extractSpaceId(spaceUrl);
  if (!id) throw new Error('Cannot name a download without a valid Space ID.');
  const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `twitter-space-${id}-${timestamp}.aac`;
}
