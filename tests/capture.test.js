import assert from 'node:assert/strict';
import test from 'node:test';
import { CaptureRegistry } from '../services/capture-registry.js';
import { DownloadController } from '../services/download-controller.js';

const spaceUrl = 'https://x.com/i/spaces/abc';
const sender = { tab: { id: 12 }, frameId: 0, url: spaceUrl };
const playlist = {
  type: 'M3U8_FOUND',
  sessionId: 'session',
  url: 'https://cdn.pscp.tv/playlist_audio.m3u8',
};

test('unrequested tabs never receive permission to capture or autoplay', () => {
  assert.deepEqual(new CaptureRegistry().authorize(sender), { active: false });
});

test('capture authorization binds the temporary tab, top frame, Space ID and session', async () => {
  const captures = new CaptureRegistry();
  const waiting = captures.wait(12, 'session', spaceUrl);
  assert.deepEqual(captures.authorize(sender), { active: true, sessionId: 'session' });
  for (const wrong of [
    { ...sender, tab: { id: 13 } },
    { ...sender, frameId: 1 },
    { ...sender, url: 'https://x.com/i/spaces/another' },
    { ...sender, url: 'https://x.com/home' },
  ]) {
    assert.deepEqual(captures.authorize(wrong), { active: false });
    assert.equal(captures.accept(playlist, wrong), false);
  }
  assert.equal(captures.accept({ ...playlist, sessionId: 'wrong' }, sender), false);
  assert.equal(
    captures.accept({ ...playlist, url: 'https://evil.test/playlist_audio.m3u8' }, sender),
    false,
  );
  assert.equal(captures.accept(playlist, sender), true);
  assert.equal(await waiting, playlist.url);
  assert.equal(captures.accept(playlist, sender), false);
  assert.deepEqual(captures.authorize(sender), { active: false });
});

test('timeouts remove capture state and reject the pending operation', async () => {
  const captures = new CaptureRegistry(5);
  await assert.rejects(captures.wait(12, 'session', spaceUrl), /Timeout/);
  assert.deepEqual(captures.authorize(sender), { active: false });
});

test('closing a tab cancels its capture without affecting another download', async () => {
  const captures = new CaptureRegistry();
  const first = captures.wait(12, 'session', spaceUrl);
  const second = captures.wait(13, 'other', spaceUrl);
  captures.cancel(12, 'closed');
  await assert.rejects(first, /closed/);
  assert.equal(
    captures.accept({ ...playlist, sessionId: 'other' }, { ...sender, tab: { id: 13 } }),
    true,
  );
  assert.equal(await second, playlist.url);
});

test('controller registers capture before navigation, then closes, downloads and saves in order', async () => {
  const events = [];
  const updates = [];
  const captures = new CaptureRegistry();
  const controller = new DownloadController({
    captures,
    tabs: {
      create: async (options) => {
        assert.equal(options.url, 'about:blank');
        events.push('create');
        return { id: 12 };
      },
      update: async () => {
        assert.equal(captures.authorize(sender).active, true);
        events.push('navigate');
        captures.accept(playlist, sender);
      },
      remove: async () => {
        events.push('close');
      },
    },
    fetcher: async (url) => {
      events.push('fetch');
      return new Response(
        String(url).endsWith('m3u8')
          ? '#EXTM3U\n#EXTINF:2,\n/a.aac'
          : new Uint8Array([0xff, 0xf1, 0x50, 0x80, 0, 0xff, 0xfc]),
      );
    },
    save: async (options) => {
      events.push('save');
      assert.match(options.url, /^data:audio\/aac;base64,/);
      return 1;
    },
    publish: (update) => updates.push(update),
  });
  await controller.run('session', spaceUrl);
  assert.deepEqual(events, ['create', 'navigate', 'close', 'fetch', 'fetch', 'save']);
  assert.equal(updates.at(-1).progress, 100);
  assert.match(updates.at(-1).message, /Chrome Downloads/);
});

test('navigation failure cancels the waiter and cleans up its temporary tab', async () => {
  const captures = new CaptureRegistry();
  const removed = [];
  const updates = [];
  const controller = new DownloadController({
    captures,
    tabs: {
      create: async () => ({ id: 12 }),
      update: () => {
        throw new Error('navigation failed');
      },
      remove: async (id) => {
        removed.push(id);
      },
    },
    save: async () => assert.fail('must not save'),
    publish: (update) => updates.push(update),
  });
  await controller.run('session', spaceUrl);
  assert.deepEqual(removed, [12]);
  assert.equal(captures.authorize(sender).active, false);
  assert.equal(updates.at(-1).progress, -1);
  assert.match(updates.at(-1).message, /navigation failed/);
});

test('invalid URLs are rejected before creating a browser tab', () => {
  const controller = new DownloadController({
    tabs: { create: () => assert.fail('must not create tab') },
    save: async () => assert.fail('must not save'),
    publish: () => {},
  });
  assert.throws(() => controller.start('https://other.test/'), /valid/);
});
