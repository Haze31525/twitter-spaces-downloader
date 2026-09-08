import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

test('manifest declares native ESM entrypoints without extra extension permissions', async () => {
  const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
  assert.equal(manifest.background.type, 'module');
  assert.deepEqual(manifest.permissions, ['storage', 'downloads', 'tabs']);
  for (const path of [
    manifest.background.service_worker,
    ...manifest.content_scripts[0].js,
    manifest.action.default_popup,
  ]) {
    await access(new URL('../' + path, import.meta.url));
  }
  const html = await readFile(new URL('../popup/popup.html', import.meta.url), 'utf8');
  assert.match(html, /<script type="module" src="popup.js"><\/script>/);
});

test('actual service worker ESM dependency graph loads and rejects unexpected message senders', async () => {
  let listener;
  let onRemoved;
  globalThis.chrome = {
    tabs: {
      onRemoved: {
        addListener: (callback) => {
          onRemoved = callback;
        },
      },
    },
    runtime: {
      getURL: (path) => 'chrome-extension://test/' + path,
      onMessage: {
        addListener: (callback) => {
          listener = callback;
        },
      },
    },
  };
  await import('../background.js');
  assert.equal(typeof onRemoved, 'function');
  let response;
  const respond = (value) => {
    response = value;
  };
  assert.equal(listener({ type: 'REQUEST_CAPTURE' }, { tab: { id: 7 } }, respond), false);
  assert.deepEqual(response, { active: false });
  listener(
    { type: 'START_DOWNLOAD', spaceUrl: 'https://x.com/i/spaces/abc' },
    { url: 'https://x.com/home' },
    respond,
  );
  assert.equal(response.status, 'error');
  assert.match(response.error, /extension popup/);
  listener(
    { type: 'START_DOWNLOAD', spaceUrl: 'invalid' },
    { url: 'chrome-extension://test/popup/popup.html' },
    respond,
  );
  assert.equal(response.status, 'error');
  assert.match(response.error, /valid/);
});
