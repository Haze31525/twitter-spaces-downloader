import assert from 'node:assert/strict';
import test from 'node:test';
import { audioDataUrl, audioFilename, isPackedAac, mergeSegments } from '../services/audio.js';
import { downloadAudio, downloadSegments } from '../services/download.js';

// A minimal synthetic ADTS header. Tests verify container handling, not audio decoding.
export const aac = new Uint8Array([0xff, 0xf1, 0x50, 0x80, 0x00, 0xff, 0xfc]);

test('AAC detection allows ID3 prefixes and rejects HTML, TS, MP3 and truncated metadata', () => {
  assert.equal(isPackedAac(aac), true);
  const id3 = new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 0, 3, 1, 2, 3]);
  assert.equal(isPackedAac(mergeSegments([id3, aac])), true);
  const footerTag = new Uint8Array([
    0x49,
    0x44,
    0x33,
    4,
    0,
    0x10,
    0,
    0,
    0,
    0,
    ...new Uint8Array(10),
  ]);
  assert.equal(isPackedAac(mergeSegments([footerTag, aac])), true);
  for (const data of [
    new TextEncoder().encode('<html>'),
    new Uint8Array([0x47, 0, 0, 0]),
    new Uint8Array([0xff, 0xfb, 0, 0, 0, 0, 0]),
    id3.subarray(0, 8),
    new Uint8Array([0x49, 0x44, 0x33, 4, 0, 0, 0xff, 0, 0, 0]),
  ]) {
    assert.equal(isPackedAac(data), false);
  }
});

test('merging and data URL encoding preserve exact bytes across chunk boundaries', () => {
  const first = Uint8Array.from({ length: 40000 }, (_, i) => i % 256);
  const second = new Uint8Array([0, 255, 65]);
  const merged = mergeSegments([first, second]);
  const encoded = audioDataUrl(merged).split(',')[1];
  assert.deepEqual(Buffer.from(encoded, 'base64'), Buffer.concat([first, second]));
  assert.equal(first.length, 40000);
});

test('filenames use validated Space IDs and a filesystem-safe timestamp', () => {
  assert.equal(
    audioFilename('https://x.com/i/spaces/abc', new Date('2026-09-08T00:00:00Z')),
    'twitter-space-abc-2026-09-08T00-00-00.aac',
  );
  assert.throws(() => audioFilename('https://other.test/'), /Space ID/);
});

test('segment retries preserve order without duplicating successful data', async () => {
  const calls = [];
  const pauses = [];
  const chunks = await downloadSegments(['https://cdn.pscp.tv/a', 'https://cdn.pscp.tv/b'], {
    fetcher: async (url, options) => {
      assert.ok(options.signal instanceof AbortSignal);
      calls.push(url);
      if (calls.length === 1) throw new Error('temporary network failure');
      return new Response(aac);
    },
    sleep: async (ms) => {
      pauses.push(ms);
    },
  });
  assert.deepEqual(calls, [
    'https://cdn.pscp.tv/a',
    'https://cdn.pscp.tv/a',
    'https://cdn.pscp.tv/b',
  ]);
  assert.deepEqual(pauses, [1000]);
  assert.equal(chunks.length, 2);
});

test('permanent HTTP failure stops after the configured attempt count', async () => {
  let attempts = 0;
  await assert.rejects(
    downloadSegments(['https://cdn.pscp.tv/a'], {
      fetcher: async () => {
        attempts++;
        return new Response('', { status: 503 });
      },
      sleep: async () => {},
      maxAttempts: 2,
    }),
    /segment 1: HTTP 503/,
  );
  assert.equal(attempts, 2);
});

test('unsupported segment content fails before it can be saved as AAC', async () => {
  await assert.rejects(
    downloadSegments(['https://cdn.pscp.tv/a'], {
      fetcher: async () => new Response('<html>Sign in</html>'),
    }),
    /not supported packed AAC/,
  );
});

test('playlist redirects become the base for relative media segment URLs', async () => {
  const requested = [];
  const audio = await downloadAudio('https://cdn.pscp.tv/old/playlist_audio.m3u8', {
    fetcher: async (url) => {
      requested.push(url);
      if (requested.length > 1) return new Response(aac);
      const response = new Response('#EXTM3U\n#EXTINF:2,\na.aac');
      Object.defineProperty(response, 'url', {
        value: 'https://cdn.pscp.tv/new/playlist_audio.m3u8',
      });
      return response;
    },
  });
  assert.equal(requested[1], 'https://cdn.pscp.tv/new/a.aac');
  assert.deepEqual(audio, aac);
});

test('master playlists are rejected without fetching their media playlist as an audio segment', async () => {
  let requests = 0;
  await assert.rejects(
    downloadAudio('https://cdn.pscp.tv/master.m3u8', {
      fetcher: async () => {
        requests++;
        return new Response('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=64000\naudio.m3u8');
      },
    }),
    /Master/,
  );
  assert.equal(requests, 1);
});
