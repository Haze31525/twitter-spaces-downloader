import assert from 'node:assert/strict';
import test from 'node:test';
import { parseM3u8 } from '../utils/m3u8-parser.js';
import {
  extractSpaceId,
  isPlaylistUrl,
  isValidSpaceUrl,
  normalizeSpaceUrl,
} from '../utils/url-validator.js';

const base = 'https://cdn.pscp.tv/folder/playlist_audio.m3u8?token=example';
const media = (...urls) => '#EXTM3U\n' + urls.map((url) => '#EXTINF:2.0,\n' + url).join('\n');

test('Space URLs normalize to a validated host and complete Space path', () => {
  assert.equal(
    normalizeSpaceUrl('https://twitter.com/i/spaces/1Ab23/peek?s=20'),
    'https://x.com/i/spaces/1Ab23',
  );
  assert.equal(extractSpaceId('https://x.com/i/spaces/1Ab23/'), '1Ab23');
  for (const invalid of [
    '',
    'http://x.com/i/spaces/abc',
    'https://x.com.evil.test/i/spaces/abc',
    'https://user:pass@x.com/i/spaces/abc',
    'https://x.com:123/i/spaces/abc',
    'https://x.com/i/spaces/abc/more',
    'https://x.com/i/spaces/abc!',
  ]) {
    assert.equal(isValidSpaceUrl(invalid), false, invalid);
    assert.equal(extractSpaceId(invalid), null);
    assert.throws(() => normalizeSpaceUrl(invalid), /valid/);
  }
});

test('playlist capture accepts only the configured HTTPS CDN', () => {
  assert.equal(isPlaylistUrl(base), true);
  for (const invalid of [
    'https://evil.test/playlist_audio.m3u8',
    'https://cdn.pscp.tv.evil.test/playlist_audio.m3u8',
    'http://cdn.pscp.tv/playlist_audio.m3u8',
    'https://user@cdn.pscp.tv/playlist_audio.m3u8',
    'https://cdn.pscp.tv/audio.aac',
  ]) {
    assert.equal(isPlaylistUrl(invalid), false);
  }
});

test('media segment URLs resolve relative, root-relative, parent and absolute references', () => {
  assert.deepEqual(
    parseM3u8(media('a.aac', '/audio/b.aac', '../c.aac', '//edge.pscp.tv/d.aac?x=1'), base),
    [
      'https://cdn.pscp.tv/folder/a.aac',
      'https://cdn.pscp.tv/audio/b.aac',
      'https://cdn.pscp.tv/c.aac',
      'https://edge.pscp.tv/d.aac?x=1',
    ],
  );
});

test('a master playlist cannot be mistaken for audio segments', () => {
  assert.throws(
    () => parseM3u8('#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=64000\naudio.m3u8', base),
    /Master/,
  );
  assert.throws(
    () => parseM3u8('#EXTM3U\n#EXT-X-MEDIA:TYPE=AUDIO,URI="audio.m3u8"', base),
    /Master/,
  );
});

test('incomplete and non-HLS responses are rejected before fetching segments', () => {
  for (const invalid of [
    '<html>Login</html>',
    '#EXTM3U',
    '#EXTM3U\n#EXTINF:2,',
    '#EXTM3U\na.aac',
    '#EXTM3U\n#EXTINF:2,\n#EXTINF:3,\na.aac',
  ]) {
    assert.throws(() => parseM3u8(invalid, base));
  }
});

test('unsupported encryption and initialization modes fail explicitly', () => {
  for (const tag of [
    '#EXT-X-KEY:METHOD=AES-128,URI="key"',
    '#EXT-X-MAP:URI="init.mp4"',
    '#EXT-X-BYTERANGE:100@0',
  ]) {
    assert.throws(() => parseM3u8(media('a.aac') + '\n' + tag, base), /not supported/);
  }
  assert.equal(parseM3u8(media('a.aac') + '\n#EXT-X-KEY:METHOD=NONE', base).length, 1);
});

test('non-HTTPS or credential-bearing segment URLs are rejected', () => {
  for (const url of [
    'http://cdn.pscp.tv/a.aac',
    'file:///a.aac',
    'https://user:pass@cdn.pscp.tv/a.aac',
  ]) {
    assert.throws(() => parseM3u8(media(url), base), /HTTPS/);
  }
});

test('a live media playlist returns its current ordered window without claiming to record it', () => {
  assert.equal(parseM3u8(media('a.aac', 'b.aac').replaceAll('\n', '\r\n'), base).length, 2);
});
