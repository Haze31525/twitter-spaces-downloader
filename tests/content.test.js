import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const source = await readFile(new URL('../content.js', import.meta.url), 'utf8');
const tick = () => new Promise((resolve) => setImmediate(resolve));

async function contentPage({
  active = false,
  entries = [],
  accepted = true,
  loading = false,
} = {}) {
  const messages = [];
  const timers = new Map();
  const events = new Map();
  let nextTimer = 0;
  let observeCount = 0;
  let disconnectCount = 0;
  let queryCount = 0;
  let performanceCallback;
  class Element {
    constructor(label, video = false) {
      this.label = label;
      this.video = video;
      this.clicks = 0;
    }
    closest() {
      return this.video ? this : null;
    }
    getAttribute(name) {
      return name === 'aria-label' ? this.label : null;
    }
    click() {
      this.clicks++;
    }
  }
  class Button extends Element {
    disabled = false;
  }
  const video = new Button('Play video', true);
  const space = new Button('Play recording');
  const context = vm.createContext({
    HTMLElement: Element,
    HTMLButtonElement: Button,
    chrome: {
      runtime: {
        sendMessage: async (message) => {
          messages.push(message);
          return message.type === 'REQUEST_CAPTURE'
            ? { active, sessionId: 'session' }
            : { accepted };
        },
      },
    },
    document: {
      readyState: loading ? 'loading' : 'complete',
      querySelectorAll: () => {
        queryCount++;
        return [video, space];
      },
      addEventListener: (name, callback) => events.set(name, callback),
    },
    window: { addEventListener: (name, callback) => events.set(name, callback) },
    performance: { getEntriesByType: () => entries.map((name) => ({ name })) },
    PerformanceObserver: class {
      constructor(callback) {
        performanceCallback = callback;
      }
      observe(options) {
        assert.equal(options.buffered, true);
        observeCount++;
      }
      disconnect() {
        disconnectCount++;
      }
    },
    setTimeout: (callback) => {
      timers.set(++nextTimer, callback);
      return nextTimer;
    },
    clearTimeout: (id) => timers.delete(id),
  });
  vm.runInContext(source, context);
  await tick();
  return {
    messages,
    timers,
    events,
    video,
    space,
    get observeCount() {
      return observeCount;
    },
    get disconnectCount() {
      return disconnectCount;
    },
    get queryCount() {
      return queryCount;
    },
    resource(name) {
      performanceCallback({ getEntries: () => [{ name }] });
    },
    runTimers() {
      for (const [id, callback] of [...timers]) {
        timers.delete(id);
        callback();
      }
    },
  };
}

test('ordinary X pages do not start observers, schedule clicks or inspect playback controls', async () => {
  const page = await contentPage();
  assert.equal(page.messages.length, 1);
  assert.equal(page.messages[0].type, 'REQUEST_CAPTURE');
  assert.equal(page.observeCount, 0);
  assert.equal(page.timers.size, 0);
  assert.equal(page.queryCount, 0);
});

test('only an authorized temporary tab can autoplay, and video controls are skipped', async () => {
  const page = await contentPage({ active: true });
  page.runTimers();
  assert.equal(page.space.clicks, 1);
  assert.equal(page.video.clicks, 0);
  assert.equal(page.timers.size, 0);
});

test('authorized playback retains the visible Play label fallback', async () => {
  const page = await contentPage({ active: true });
  page.space.label = '';
  page.space.textContent = 'Play';
  page.runTimers();
  assert.equal(page.space.clicks, 1);
  assert.equal(page.video.clicks, 0);
});

test('buffered playlist detection reports the session once and stops playback retries', async () => {
  const url = 'https://cdn.pscp.tv/playlist_audio.m3u8?token=example';
  const page = await contentPage({ active: true, entries: [url, url] });
  assert.equal(page.messages.length, 2);
  assert.equal(page.messages[1].sessionId, 'session');
  assert.equal(page.messages[1].url, url);
  assert.equal(page.timers.size, 0);
  assert.equal(page.disconnectCount, 1);
  assert.equal(page.space.clicks, 0);
});

test('an unrelated resource or rejected playlist does not stop discovery of the correct playlist', async () => {
  const page = await contentPage({ active: true, accepted: false });
  page.resource('https://cdn.pscp.tv/photo.jpg');
  page.resource('https://cdn.pscp.tv/playlist_first.m3u8');
  page.resource('https://cdn.pscp.tv/playlist_second.m3u8');
  await tick();
  assert.equal(page.messages.length, 3);
  assert.equal(page.disconnectCount, 0);
});

test('capture waits for DOM readiness and pagehide cancels pending playback', async () => {
  const page = await contentPage({ active: true, loading: true });
  assert.equal(page.observeCount, 0);
  page.events.get('DOMContentLoaded')();
  assert.equal(page.observeCount, 1);
  page.events.get('pagehide')();
  page.runTimers();
  assert.equal(page.space.clicks, 0);
  assert.equal(page.disconnectCount, 1);
});
