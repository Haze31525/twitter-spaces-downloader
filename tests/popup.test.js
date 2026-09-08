import assert from 'node:assert/strict';
import test from 'node:test';

const tick = () => new Promise((resolve) => setImmediate(resolve));
let importId = 0;

async function popup(sendMessage) {
  class Element {
    textContent = '';
    style = {};
    listeners = new Map();
    classes = new Set(['hidden']);
    classList = {
      add: (value) => this.classes.add(value),
      remove: (value) => this.classes.delete(value),
      toggle: (value, enabled) => (enabled ? this.classes.add(value) : this.classes.delete(value)),
    };
    addEventListener(name, callback) {
      this.listeners.set(name, callback);
    }
  }
  class Input extends Element {
    value = '';
    disabled = false;
  }
  class Button extends Element {
    disabled = false;
  }
  const elements = Object.fromEntries(
    [
      'urlError',
      'progressContainer',
      'progressFill',
      'statusMessage',
      'errorContainer',
      'errorMessage',
      'successContainer',
    ].map((id) => [id, new Element()]),
  );
  elements.spaceUrl = new Input();
  elements.downloadBtn = new Button();
  let listener;
  globalThis.HTMLElement = Element;
  globalThis.HTMLInputElement = Input;
  globalThis.HTMLButtonElement = Button;
  globalThis.document = { getElementById: (id) => elements[id] };
  globalThis.chrome = {
    storage: { local: { get: async () => ({}), set: async () => {} } },
    runtime: {
      sendMessage,
      onMessage: {
        addListener: (callback) => {
          listener = callback;
        },
      },
    },
  };
  await import('../popup/popup.js?test=' + ++importId);
  await tick();
  return {
    elements,
    progress: (sessionId, progress, message = 'status') =>
      listener({
        type: 'DOWNLOAD_PROGRESS',
        sessionId,
        progress,
        message,
      }),
    async start(url = 'https://x.com/i/spaces/abc') {
      elements.spaceUrl.value = url;
      elements.downloadBtn.listeners.get('click')();
      await tick();
    },
  };
}

test('popup validates URLs before sending any download request', async () => {
  const page = await popup(async () => assert.fail('must not send'));
  await page.start('https://example.com/');
  assert.match(page.elements.urlError.textContent, /valid/);
  assert.equal(page.elements.downloadBtn.disabled, false);
});

test('popup surfaces background errors and enables retry', async () => {
  const page = await popup(async () => ({ status: 'error', error: 'unavailable' }));
  await page.start();
  assert.equal(page.elements.downloadBtn.disabled, false);
  assert.equal(page.elements.errorMessage.textContent, 'unavailable');
  assert.equal(page.elements.errorContainer.classes.has('hidden'), false);
});

test('progress belongs to the selected session and unrelated sessions cannot finish the popup', async () => {
  const page = await popup(async () => ({ status: 'started', sessionId: 'mine' }));
  await page.start();
  page.progress('other', 100);
  assert.equal(page.elements.downloadBtn.disabled, true);
  page.progress('mine', 55, 'Downloading');
  assert.equal(page.elements.progressFill.style.width, '55%');
  page.progress('mine', 100);
  assert.equal(page.elements.downloadBtn.disabled, false);
  assert.equal(page.elements.successContainer.classes.has('hidden'), false);
});

test('early completion arriving before the start response is retained', async () => {
  let acknowledge;
  const page = await popup(
    () =>
      new Promise((resolve) => {
        acknowledge = resolve;
      }),
  );
  await page.start();
  page.progress('mine', -1, 'tab creation failed');
  acknowledge({ status: 'started', sessionId: 'mine' });
  await tick();
  assert.equal(page.elements.downloadBtn.disabled, false);
  assert.equal(page.elements.errorMessage.textContent, 'tab creation failed');
});
