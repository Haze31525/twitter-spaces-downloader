import assert from 'node:assert/strict';
import test from 'node:test';
import {
  isPlaylistFound,
  isProgressMessage,
  isRequestCapture,
  isStartDownload,
} from '../utils/messages.js';

test('message guards reject missing or mistyped fields before browser actions', () => {
  for (const value of [null, undefined, '', 3, [], {}]) {
    assert.equal(isStartDownload(value), false);
    assert.equal(isPlaylistFound(value), false);
    assert.equal(isProgressMessage(value), false);
    assert.equal(isRequestCapture(value), false);
  }
  assert.equal(isStartDownload({ type: 'START_DOWNLOAD', spaceUrl: 4 }), false);
  assert.equal(isPlaylistFound({ type: 'M3U8_FOUND', url: 'url' }), false);
  assert.equal(isStartDownload({ type: 'START_DOWNLOAD', spaceUrl: 'url' }), true);
  assert.equal(isRequestCapture({ type: 'REQUEST_CAPTURE' }), true);
});

test('progress rejects non-finite numbers and requires a session ID', () => {
  const update = { type: 'DOWNLOAD_PROGRESS', sessionId: 'session', message: 'text', progress: 20 };
  assert.equal(isProgressMessage(update), true);
  for (const progress of [NaN, Infinity, '20', null]) {
    assert.equal(isProgressMessage({ ...update, progress }), false);
  }
  assert.equal(isProgressMessage({ ...update, sessionId: undefined }), false);
});
